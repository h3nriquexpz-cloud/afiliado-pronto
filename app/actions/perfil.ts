"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirUsuario, criarClienteServer } from "@/lib/supabase/server";
import type { Resultado } from "./personagens";

export async function alternarSugestaoSemanal(ativo: boolean): Promise<Resultado> {
  const { supabase, user } = await exigirUsuario();
  const { error } = await supabase.from("profiles").update({ sugestao_semanal: ativo }).eq("id", user.id);
  if (error) return { ok: false, erro: "Não foi possível salvar." };
  revalidatePath("/perfil");
  return { ok: true };
}

export async function marcarAlertasLidos(ids?: string[]): Promise<Resultado> {
  const { supabase, user } = await exigirUsuario();
  let q = supabase.from("alertas").update({ lido: true }).eq("user_id", user.id).eq("lido", false);
  if (ids?.length) q = q.in("id", ids);
  const { error } = await q;
  if (error) return { ok: false, erro: "Não foi possível marcar como lido." };
  revalidatePath("/alertas", "layout");
  return { ok: true };
}

export async function sair() {
  const supabase = criarClienteServer();
  await supabase.auth.signOut();
  redirect("/login");
}
