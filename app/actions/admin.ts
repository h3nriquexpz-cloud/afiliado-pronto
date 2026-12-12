"use server";
import { revalidatePath } from "next/cache";
import { exigirAdmin } from "@/lib/supabase/server";
import { movimentarCreditos } from "@/lib/creditos";
import { paraCentavos } from "@/lib/format";
import { enviarArquivo, extensaoDoTipo } from "@/lib/storage";
import { camposProduto } from "@/lib/produto-form";
import type { Resultado } from "./personagens";

/** Req. 41: ajuste de créditos com registro no extrato. */
export async function ajustarCreditos(form: FormData): Promise<Resultado<{ saldo: number }>> {
  const { user } = await exigirAdmin();
  const userId = String(form.get("user_id"));
  const quantidade = Math.trunc(Number(form.get("quantidade")));
  const motivo = String(form.get("motivo") ?? "").trim();
  if (!quantidade) return { ok: false, erro: "Informe uma quantidade diferente de zero." };
  if (!motivo) return { ok: false, erro: "Informe o motivo do ajuste." };
  try {
    const saldo = await movimentarCreditos({
      userId,
      tipo: "ajuste",
      quantidade,
      descricao: `Ajuste do admin: ${motivo} (por ${user.email})`,
    });
    revalidatePath("/admin/usuarios");
    return { ok: true, dados: { saldo } };
  } catch (e) {
    return { ok: false, erro: (e as Error).message };
  }
}

export async function salvarPlano(form: FormData): Promise<Resultado> {
  const { supabase } = await exigirAdmin();
  const id = (form.get("id") as string) || null;
  const dados = {
    nome: String(form.get("nome") ?? "").trim(),
    descricao: String(form.get("descricao") ?? "").trim() || null,
    preco_centavos: paraCentavos(String(form.get("preco") ?? "0")) ?? 0,
    creditos_mensais: Math.max(0, Math.trunc(Number(form.get("creditos_mensais") ?? 0))),
    ativo: form.get("ativo") === "on",
  };
  if (!dados.nome) return { ok: false, erro: "Informe o nome do plano." };
  const { error } = id ? await supabase.from("planos").update(dados).eq("id", id) : await supabase.from("planos").insert(dados);
  if (error) return { ok: false, erro: "Não foi possível salvar o plano." };
  revalidatePath("/admin/planos");
  return { ok: true };
}

/** Req. 15/40: curadoria compartilhada. */
export async function salvarProdutoCurado(form: FormData): Promise<Resultado> {
  const { supabase, user } = await exigirAdmin();
  const id = (form.get("id") as string) || null;
  const campos = await camposProduto(form);
  if (!campos.nome) return { ok: false, erro: "Informe o nome do produto." };
  const tendencia = String(form.get("tendencia") ?? "") || null;
  const arquivo = form.get("foto") as File | null;
  let foto_url: string | undefined;
  if (arquivo && arquivo.size > 0) {
    foto_url = await enviarArquivo(`${user.id}/produtos/${Date.now()}.${extensaoDoTipo(arquivo.type)}`, await arquivo.arrayBuffer(), arquivo.type);
  }
  const dados = { ...campos, tendencia, ...(foto_url ? { foto_url } : {}) };
  const { error } = id
    ? await supabase.from("produtos").update(dados).eq("id", id)
    : await supabase.from("produtos").insert({ ...dados, criado_por: user.id, publico: form.get("publico") === "on" });
  if (error) return { ok: false, erro: `Não foi possível salvar: ${error.message}` };
  revalidatePath("/admin/produtos");
  revalidatePath("/produtos");
  return { ok: true };
}

export async function publicarProduto(id: string, publico: boolean): Promise<Resultado> {
  const { supabase } = await exigirAdmin();
  const { error } = await supabase.from("produtos").update({ publico, status: "ativo" }).eq("id", id);
  if (error) return { ok: false, erro: "Não foi possível publicar." };
  revalidatePath("/admin/produtos");
  revalidatePath("/produtos");
  return { ok: true };
}

export async function arquivarProduto(id: string, arquivar: boolean): Promise<Resultado> {
  const { supabase } = await exigirAdmin();
  const { error } = await supabase.from("produtos").update({ status: arquivar ? "arquivado" : "ativo" }).eq("id", id);
  if (error) return { ok: false, erro: "Não foi possível atualizar." };
  revalidatePath("/admin/produtos");
  revalidatePath("/produtos");
  return { ok: true };
}
