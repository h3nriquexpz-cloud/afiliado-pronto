"use server";
import { revalidatePath } from "next/cache";
import { exigirUsuario } from "@/lib/supabase/server";
import type { Roteiro } from "@/types";
import type { Resultado } from "./personagens";

/** Req. 19: editar a fala de cada cena antes de gerar. */
export async function salvarRoteiro(
  projetoId: string,
  cenas: { id: string; fala: string }[],
  legenda: string,
  hashtags: string,
): Promise<Resultado> {
  const { supabase } = await exigirUsuario();
  const { data: projeto } = await supabase.from("projetos_video").select("roteiro").eq("id", projetoId).single();
  if (!projeto) return { ok: false, erro: "Vídeo não encontrado." };

  const { data: atuais } = await supabase.from("cenas_video").select("id, ordem, status").eq("projeto_id", projetoId);
  const mapa = new Map((atuais ?? []).map((c) => [c.id, c]));

  for (const c of cenas) {
    const fala = c.fala.trim();
    if (!fala) return { ok: false, erro: "Nenhuma fala pode ficar vazia." };
    if (fala.split(/\s+/).length > 28) return { ok: false, erro: "Uma das falas está longa demais para 8 segundos." };
    const atual = mapa.get(c.id);
    if (!atual) continue;
    if (atual.status === "gerando") return { ok: false, erro: "Espere a cena terminar de gerar para editar." };
    await supabase.from("cenas_video").update({ fala }).eq("id", c.id);
  }

  const roteiro = projeto.roteiro as Roteiro | null;
  if (roteiro) {
    const porOrdem = new Map(cenas.map((c) => [mapa.get(c.id)?.ordem, c.fala.trim()]));
    roteiro.cenas = roteiro.cenas.map((rc) => ({ ...rc, fala: porOrdem.get(rc.ordem) ?? rc.fala }));
    roteiro.legenda = legenda;
    roteiro.hashtags = hashtags.split(/[\s,]+/).map((h) => h.replace(/^#/, "")).filter(Boolean);
  }
  await supabase.from("projetos_video").update({ legenda, hashtags, roteiro }).eq("id", projetoId);
  revalidatePath(`/videos/${projetoId}`);
  return { ok: true };
}

export async function alternarFavoritoVideo(projetoId: string, favoritar: boolean): Promise<Resultado> {
  const { supabase, user } = await exigirUsuario();
  const { error } = favoritar
    ? await supabase.from("videos_favoritos").upsert({ user_id: user.id, projeto_id: projetoId })
    : await supabase.from("videos_favoritos").delete().eq("user_id", user.id).eq("projeto_id", projetoId);
  if (error) return { ok: false, erro: "Não foi possível atualizar o favorito." };
  revalidatePath("/videos");
  revalidatePath("/favoritos");
  return { ok: true };
}

export async function excluirVideo(projetoId: string): Promise<Resultado> {
  const { supabase } = await exigirUsuario();
  const { data: gerando } = await supabase.from("cenas_video").select("id").eq("projeto_id", projetoId).eq("status", "gerando").limit(1);
  if (gerando?.length) return { ok: false, erro: "Espere as cenas terminarem de gerar para excluir." };
  const { error } = await supabase.from("projetos_video").delete().eq("id", projetoId);
  if (error) return { ok: false, erro: "Não foi possível excluir." };
  revalidatePath("/videos");
  return { ok: true };
}
