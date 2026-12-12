"use server";
import { revalidatePath } from "next/cache";
import { exigirUsuario } from "@/lib/supabase/server";
import { enviarArquivo, extensaoDoTipo } from "@/lib/storage";
import { camposProduto } from "@/lib/produto-form";
import type { Resultado } from "./personagens";

async function salvarFoto(userId: string, arquivo: File | null) {
  if (!arquivo || arquivo.size === 0) return null;
  if (!arquivo.type.startsWith("image/")) throw new Error("A foto precisa ser uma imagem.");
  return enviarArquivo(`${userId}/produtos/${Date.now()}.${extensaoDoTipo(arquivo.type)}`, await arquivo.arrayBuffer(), arquivo.type);
}

/** Req. 13: cadastro manual (produto privado do usuário). */
export async function criarProdutoManual(form: FormData): Promise<Resultado<{ id: string }>> {
  const { supabase, user } = await exigirUsuario();
  const campos = await camposProduto(form);
  if (!campos.nome) return { ok: false, erro: "Informe o nome do produto." };
  if (campos.nota != null && (campos.nota < 0 || campos.nota > 5)) return { ok: false, erro: "A nota vai de 0 a 5." };
  let foto: string | null = null;
  try {
    foto = await salvarFoto(user.id, form.get("foto") as File | null);
  } catch (e) {
    return { ok: false, erro: (e as Error).message };
  }
  const { data, error } = await supabase
    .from("produtos")
    .insert({ ...campos, foto_url: foto, criado_por: user.id, publico: false })
    .select("id")
    .single();
  if (error || !data) return { ok: false, erro: "Não foi possível salvar o produto." };
  revalidatePath("/produtos");
  return { ok: true, dados: { id: data.id } };
}

/** Req. 14: usuário confere os campos extraídos e confirma. */
export async function confirmarImportacao(form: FormData): Promise<Resultado<{ id: string }>> {
  const { supabase, user } = await exigirUsuario();
  const importacaoId = String(form.get("importacao_id"));
  const { data: imp } = await supabase.from("importacoes_produto").select("*").eq("id", importacaoId).single();
  if (!imp) return { ok: false, erro: "Importação não encontrada." };
  if (imp.status === "confirmado") return { ok: false, erro: "Essa importação já foi salva." };

  const campos = await camposProduto(form);
  if (!campos.nome) return { ok: false, erro: "Informe o nome do produto." };

  let foto: string | null = null;
  try {
    foto = await salvarFoto(user.id, form.get("foto") as File | null);
  } catch (e) {
    return { ok: false, erro: (e as Error).message };
  }

  const { data, error } = await supabase
    .from("produtos")
    .insert({ ...campos, foto_url: foto, criado_por: user.id, publico: false })
    .select("id")
    .single();
  if (error || !data) return { ok: false, erro: "Não foi possível salvar o produto." };

  await supabase.from("importacoes_produto").update({ status: "confirmado", produto_id: data.id }).eq("id", importacaoId);
  revalidatePath("/produtos");
  return { ok: true, dados: { id: data.id } };
}

export async function alternarFavoritoProduto(produtoId: string, favoritar: boolean): Promise<Resultado> {
  const { supabase, user } = await exigirUsuario();
  const { error } = favoritar
    ? await supabase.from("produtos_favoritos").upsert({ user_id: user.id, produto_id: produtoId })
    : await supabase.from("produtos_favoritos").delete().eq("user_id", user.id).eq("produto_id", produtoId);
  if (error) return { ok: false, erro: "Não foi possível atualizar o favorito." };
  revalidatePath("/favoritos");
  return { ok: true };
}

export async function arquivarProdutoProprio(produtoId: string): Promise<Resultado> {
  const { supabase } = await exigirUsuario();
  const { error } = await supabase.from("produtos").update({ status: "arquivado" }).eq("id", produtoId);
  if (error) return { ok: false, erro: "Não foi possível arquivar." };
  revalidatePath("/produtos");
  return { ok: true };
}
