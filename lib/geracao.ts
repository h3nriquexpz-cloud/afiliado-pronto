import "server-only";
import { criarClienteAdmin } from "@/lib/supabase/server";
import { obterProvedorVideo, type ImagemRef } from "@/lib/providers/video";
import { baixarArquivo, enviarArquivo } from "@/lib/storage";
import { debitar, estornar, SaldoInsuficienteError } from "@/lib/creditos";
import { env } from "@/lib/env";
import type { CenaVideo, Personagem, Produto, ProjetoVideo } from "@/types";

type ProjetoCompleto = ProjetoVideo & { personagem: Personagem; produto: Produto; cenas: CenaVideo[] };

async function carregarProjeto(projetoId: string): Promise<ProjetoCompleto> {
  const admin = criarClienteAdmin();
  const { data, error } = await admin
    .from("projetos_video")
    .select("*, personagem:personagens(*), produto:produtos(*), cenas:cenas_video(*)")
    .eq("id", projetoId)
    .single();
  if (error || !data) throw new Error("Projeto não encontrado.");
  const p = data as ProjetoCompleto;
  p.cenas.sort((a, b) => a.ordem - b.ordem);
  return p;
}

async function imagemComoRef(caminho: string | null | undefined): Promise<ImagemRef | null> {
  if (!caminho) return null;
  try {
    const { bytes, tipo } = await baixarArquivo(caminho);
    if (!/^image\/(png|jpe?g|webp)/.test(tipo)) return null; // o provedor não aceita SVG/GIF
    return { base64: bytes.toString("base64"), tipo };
  } catch {
    return null;
  }
}

async function referencias(p: ProjetoCompleto) {
  const [imagemReferencia, imagemProduto] = await Promise.all([
    imagemComoRef(p.personagem.imagem_base_url),
    imagemComoRef(p.produto.foto_url),
  ]);
  return { imagemReferencia, imagemProduto };
}

/** Debita, envia ao provedor e marca a cena como "gerando". Estorna se o envio falhar. */
async function dispararCena(p: ProjetoCompleto, cena: CenaVideo, refs: { imagemReferencia: ImagemRef | null; imagemProduto: ImagemRef | null }) {
  const admin = criarClienteAdmin();
  const custo = env.creditosPorCena;

  // trava otimista: só uma requisição consegue tirar a cena de pendente/erro
  const { data: travada } = await admin
    .from("cenas_video")
    .update({ status: "gerando", provedor_job_id: null, video_url: null })
    .eq("id", cena.id)
    .in("status", ["pendente", "erro"])
    .select("id")
    .maybeSingle();
  if (!travada) return { ok: false, motivo: "Cena já está em geração." };

  try {
    await debitar(p.user_id, custo, `Cena ${cena.ordem} — ${p.titulo ?? p.produto.nome}`, p.id);
  } catch (e) {
    await admin.from("cenas_video").update({ status: cena.status }).eq("id", cena.id);
    throw e;
  }

  try {
    const provedor = obterProvedorVideo();
    const { jobId } = await provedor.gerarCena({
      promptVisual: cena.prompt_visual ?? "",
      fala: cena.fala ?? "",
      imagemReferencia: refs.imagemReferencia,
      imagemProduto: refs.imagemProduto,
      duracao: cena.duracao_seg,
      formato: "9:16",
      idioma: p.personagem.idioma,
      estiloVoz: p.personagem.estilo_voz,
    });
    await admin
      .from("cenas_video")
      .update({ provedor_job_id: jobId, custo_creditos: cena.custo_creditos + custo })
      .eq("id", cena.id);
    return { ok: true };
  } catch (e) {
    await admin.from("cenas_video").update({ status: "erro" }).eq("id", cena.id);
    await estornar(p.user_id, custo, `Estorno: cena ${cena.ordem} não pôde ser enviada`, p.id);
    return { ok: false, motivo: (e as Error).message };
  }
}

/** Req. 20/35/38: gera todas as cenas pendentes do projeto. */
export async function iniciarGeracao(projetoId: string, userId: string) {
  const p = await carregarProjeto(projetoId);
  if (p.user_id !== userId) throw new Error("Projeto não encontrado.");

  const alvo = p.cenas.filter((c) => c.status === "pendente" || c.status === "erro");
  if (!alvo.length) return { enviadas: 0, falhas: [] as string[] };

  const admin = criarClienteAdmin();
  const { data: perfil } = await admin.from("profiles").select("creditos").eq("id", userId).single();
  const total = alvo.length * env.creditosPorCena;
  if (!perfil || perfil.creditos < total) throw new SaldoInsuficienteError();

  await admin.from("projetos_video").update({ status: "gerando" }).eq("id", p.id);
  const refs = await referencias(p);

  let enviadas = 0;
  const falhas: string[] = [];
  for (const cena of alvo) {
    const r = await dispararCena(p, cena, refs);
    if (r.ok) enviadas++;
    else if (r.motivo) falhas.push(`Cena ${cena.ordem}: ${r.motivo}`);
  }
  await recalcularStatusProjeto(p.id);
  return { enviadas, falhas };
}

/** Req. 23: refazer só uma cena. */
export async function refazerCena(cenaId: string, userId: string) {
  const admin = criarClienteAdmin();
  const { data: cena } = await admin.from("cenas_video").select("projeto_id, status").eq("id", cenaId).single();
  if (!cena) throw new Error("Cena não encontrada.");
  if (cena.status === "gerando") throw new Error("Essa cena ainda está sendo gerada.");

  const p = await carregarProjeto(cena.projeto_id);
  if (p.user_id !== userId) throw new Error("Cena não encontrada.");

  const { data: perfil } = await admin.from("profiles").select("creditos").eq("id", userId).single();
  if (!perfil || perfil.creditos < env.creditosPorCena) throw new SaldoInsuficienteError();

  // cena pronta volta para "pendente" para poder ser regerada
  await admin.from("cenas_video").update({ status: "pendente" }).eq("id", cenaId).eq("status", "pronta");
  const atual = { ...(p.cenas.find((c) => c.id === cenaId) as CenaVideo), status: "pendente" as const };

  await admin.from("projetos_video").update({ status: "gerando" }).eq("id", p.id);
  const r = await dispararCena(p, atual, await referencias(p));
  await recalcularStatusProjeto(p.id);
  if (!r.ok) throw new Error(r.motivo ?? "Não foi possível refazer a cena.");
}

/** Consulta o provedor e conclui a cena (salva o vídeo ou estorna). */
export async function atualizarCena(cena: Pick<CenaVideo, "id" | "projeto_id" | "ordem" | "provedor_job_id" | "duracao_seg">) {
  if (!cena.provedor_job_id) return;
  const provedor = obterProvedorVideo();
  const r = await provedor.consultarJob(cena.provedor_job_id);
  if (r.status === "gerando") return;
  await concluirCena(cena, r.status === "pronta" ? { url: r.url! } : { erro: r.erro ?? "Falha na geração" });
}

export async function concluirCena(
  cena: Pick<CenaVideo, "id" | "projeto_id" | "ordem" | "provedor_job_id" | "duracao_seg">,
  resultado: { url: string } | { erro: string },
) {
  const admin = criarClienteAdmin();
  const { data: projeto } = await admin.from("projetos_video").select("user_id").eq("id", cena.projeto_id).single();
  if (!projeto) return;

  if ("url" in resultado) {
    const provedor = obterProvedorVideo();
    let caminho: string;
    try {
      const { bytes, tipo } = await provedor.baixarVideo(resultado.url);
      const sufixo = (cena.provedor_job_id ?? "x").replace(/[^a-zA-Z0-9]/g, "").slice(-16);
      caminho = await enviarArquivo(`${projeto.user_id}/cenas/${cena.id}-${sufixo}.mp4`, bytes, tipo);
    } catch (e) {
      return concluirCena(cena, { erro: (e as Error).message });
    }
    const { data: ok } = await admin
      .from("cenas_video")
      .update({
        status: "pronta",
        video_url: caminho,
        custo_provedor_centavos: cena.duracao_seg * env.custoProvedorCentavosPorSeg,
      })
      .eq("id", cena.id)
      .eq("status", "gerando")
      .select("id")
      .maybeSingle();
    if (ok) await recalcularStatusProjeto(cena.projeto_id);
    return;
  }

  // erro: só quem tirar a cena de "gerando" estorna (evita estorno duplicado),
  // e só estorna o que foi de fato debitado nesta cena (custo_creditos).
  const { data: ok } = await admin
    .from("cenas_video")
    .update({ status: "erro" })
    .eq("id", cena.id)
    .eq("status", "gerando")
    .select("id, custo_creditos")
    .maybeSingle();
  if (ok) {
    const devolver = Math.min(env.creditosPorCena, ok.custo_creditos);
    if (devolver > 0) {
      await admin.from("cenas_video").update({ custo_creditos: ok.custo_creditos - devolver }).eq("id", cena.id);
      await estornar(projeto.user_id, devolver, `Estorno: cena ${cena.ordem} falhou (${resultado.erro.slice(0, 80)})`, cena.projeto_id);
    }
    await recalcularStatusProjeto(cena.projeto_id);
  }
}

export async function recalcularStatusProjeto(projetoId: string) {
  const admin = criarClienteAdmin();
  const { data: projeto } = await admin
    .from("projetos_video")
    .select("id, user_id, status, titulo, cenas:cenas_video(status, custo_creditos)")
    .eq("id", projetoId)
    .single();
  if (!projeto) return;
  const cenas = projeto.cenas as { status: string; custo_creditos: number }[];
  const custo = cenas.reduce((s, c) => s + c.custo_creditos, 0);

  let novo: ProjetoVideo["status"] = projeto.status as ProjetoVideo["status"];
  if (cenas.some((c) => c.status === "gerando")) novo = "gerando";
  else if (cenas.length && cenas.every((c) => c.status === "pronta")) novo = "pronto";
  else if (cenas.some((c) => c.status === "erro")) novo = "erro";
  else if (cenas.every((c) => c.status === "pendente")) novo = "roteiro_pronto";

  await admin.from("projetos_video").update({ status: novo, custo_creditos: custo }).eq("id", projetoId);

  if (novo === "pronto" && projeto.status !== "pronto") {
    await admin.from("alertas").insert({
      user_id: projeto.user_id,
      tipo: "video_pronto",
      projeto_id: projetoId,
      mensagem: `Seu vídeo "${projeto.titulo ?? "sem título"}" está pronto para baixar!`,
    });
  }
}

/** Polling: usado pelo cron e pela tela de detalhe enquanto há cenas gerando. */
export async function atualizarCenasEmAndamento(filtro?: { projetoId?: string }) {
  const admin = criarClienteAdmin();
  let q = admin
    .from("cenas_video")
    .select("id, projeto_id, ordem, provedor_job_id, duracao_seg")
    .eq("status", "gerando")
    .not("provedor_job_id", "is", null)
    .limit(50);
  if (filtro?.projetoId) q = q.eq("projeto_id", filtro.projetoId);
  const { data } = await q;
  const cenas = data ?? [];
  await Promise.allSettled(cenas.map((c) => atualizarCena(c)));
  return cenas.length;
}
