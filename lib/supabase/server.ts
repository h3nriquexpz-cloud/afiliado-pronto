import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { env } from "@/lib/env";
import type { Profile } from "@/types";

/** Cliente com a sessão do usuário (respeita RLS). */
export function criarClienteServer() {
  const cookieStore = cookies();
  return createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(lista) {
        try {
          lista.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // chamado de Server Component: o middleware renova a sessão
        }
      },
    },
  });
}

/** Cliente service role: ignora RLS. Só no servidor, só para operações privilegiadas. */
export function criarClienteAdmin() {
  return createClient(env.supabaseUrl, env.supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Usuário logado + perfil, ou redireciona para o login. */
export async function exigirUsuario() {
  const supabase = criarClienteServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: perfil } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!perfil) redirect("/login");
  return { supabase, user, perfil: perfil as Profile };
}

export async function exigirAdmin() {
  const ctx = await exigirUsuario();
  if (ctx.perfil.papel !== "admin") redirect("/inicio");
  return ctx;
}

/** Para route handlers: retorna null em vez de redirecionar. */
export async function usuarioDaRequisicao() {
  const supabase = criarClienteServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: perfil } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!perfil) return null;
  return { supabase, user, perfil: perfil as Profile };
}
