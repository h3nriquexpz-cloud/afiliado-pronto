"use server";
import { revalidatePath } from "next/cache";
import { exigirUsuario } from "@/lib/supabase/server";
import { enviarArquivo, extensaoDoTipo } from "@/lib/storage";

export type Resultado<T = undefined> = { ok: true; dados?: T } | { ok: false; erro: string };

export async function salvarPersonagem(form: FormData): Promise<Resultado<{ id: string }>> {
  const { supabase, user } = await exigirUsuario();
  const id = (form.get("id") as string) || null;
  const nome = String(form.get("nome") ?? "").trim();
  if (!nome) return { ok: false, erro: "Dê um nome ao personagem." };

  const dados = {
    nome,
    descricao: String(form.get("descricao") ?? "").trim() || null,
    prompt_imagem: String(form.get("prompt_imagem") ?? "").trim() || null,
    cenario: String(form.get("cenario") ?? "").trim() || null,
    estilo_voz: String(form.get("estilo_voz") ?? "").trim() || null,
    idioma: String(form.get("idioma") ?? "pt-BR"),
  };

  if (id) {
    const { error } = await supabase.from("personagens").update(dados).eq("id", id);
    if (error) return { ok: false, erro: "Não foi possível salvar." };
    revalidatePath("/personagens");
    return { ok: true, dados: { id } };
  }

  const { count } = await supabase.from("personagens").select("id", { count: "exact", head: true }).eq("padrao", true);
  const { data, error } = await supabase
    .from("personagens")
    .insert({ ...dados, user_id: user.id, padrao: (count ?? 0) === 0 })
    .select("id")
    .single();
  if (error || !data) return { ok: false, erro: "Não foi possível criar o personagem." };
  revalidatePath("/personagens");
  return { ok: true, dados: { id: data.id } };
}

export async function aprovarImagem(personagemId: string, caminho: string): Promise<Resultado> {
  const { supabase } = await exigirUsuario();
  const { data: p } = await supabase.from("personagens").select("imagens_versoes").eq("id", personagemId).single();
  if (!p || !p.imagens_versoes.includes(caminho)) return { ok: false, erro: "Imagem não encontrada." };
  const { error } = await supabase.from("personagens").update({ imagem_base_url: caminho, aprovado: true }).eq("id", personagemId);
  if (error) return { ok: false, erro: "Não foi possível aprovar." };
  revalidatePath("/personagens");
  return { ok: true };
}

/** Req. 6: imagem própria como base do personagem. */
export async function enviarImagemPropria(form: FormData): Promise<Resultado> {
  const { supabase, user } = await exigirUsuario();
  const id = String(form.get("id"));
  const arquivo = form.get("arquivo") as File | null;
  if (!arquivo || arquivo.size === 0) return { ok: false, erro: "Escolha uma imagem." };
  if (!/^image\/(png|jpe?g|webp)$/.test(arquivo.type)) return { ok: false, erro: "Use uma imagem JPG, PNG ou WEBP." };
  if (arquivo.size > 10 * 1024 * 1024) return { ok: false, erro: "Imagem muito grande (máx. 10 MB)." };

  const { data: p } = await supabase.from("personagens").select("id, imagens_versoes").eq("id", id).single();
  if (!p) return { ok: false, erro: "Personagem não encontrado." };

  const caminho = await enviarArquivo(
    `${user.id}/personagens/${id}-propria-${Date.now()}.${extensaoDoTipo(arquivo.type)}`,
    await arquivo.arrayBuffer(),
    arquivo.type,
  );
  await supabase
    .from("personagens")
    .update({ imagem_base_url: caminho, aprovado: true, imagens_versoes: [...p.imagens_versoes, caminho] })
    .eq("id", id);
  revalidatePath("/personagens");
  return { ok: true };
}

export async function definirPadrao(id: string): Promise<Resultado> {
  const { supabase, user } = await exigirUsuario();
  await supabase.from("personagens").update({ padrao: false }).eq("user_id", user.id).eq("padrao", true);
  const { error } = await supabase.from("personagens").update({ padrao: true, ativo: true }).eq("id", id);
  if (error) return { ok: false, erro: "Não foi possível definir como padrão." };
  revalidatePath("/personagens");
  return { ok: true };
}

export async function alternarArquivado(id: string, ativo: boolean): Promise<Resultado> {
  const { supabase } = await exigirUsuario();
  const { error } = await supabase
    .from("personagens")
    .update(ativo ? { ativo: true } : { ativo: false, padrao: false })
    .eq("id", id);
  if (error) return { ok: false, erro: "Não foi possível atualizar." };
  revalidatePath("/personagens");
  return { ok: true };
}
