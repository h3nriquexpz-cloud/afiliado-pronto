import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { urlsAssinadas } from "@/lib/storage";
import type { Produto, ProjetoVideo, CenaVideo, Personagem } from "@/types";

export async function comFotos<T extends Produto>(produtos: T[]) {
  const assinar = await urlsAssinadas(produtos.map((p) => p.foto_url));
  return produtos.map((p) => ({ ...p, fotoAssinada: assinar(p.foto_url) }));
}

export async function favoritosProdutos(supabase: SupabaseClient, userId: string) {
  const { data } = await supabase.from("produtos_favoritos").select("produto_id").eq("user_id", userId);
  return new Set((data ?? []).map((f) => f.produto_id as string));
}

export async function favoritosVideos(supabase: SupabaseClient, userId: string) {
  const { data } = await supabase.from("videos_favoritos").select("projeto_id").eq("user_id", userId);
  return new Set((data ?? []).map((f) => f.projeto_id as string));
}

export type VideoLista = ProjetoVideo & {
  produto: Pick<Produto, "nome" | "foto_url"> | null;
  personagem: Pick<Personagem, "nome" | "imagem_base_url"> | null;
  cenas: Pick<CenaVideo, "status" | "video_url" | "ordem">[];
  miniatura: string | null;
  primeiraCena: string | null;
};

/** Req. 28: lista de vídeos com status e miniatura. */
export async function listarVideos(supabase: SupabaseClient, opcoes: { limite?: number; ids?: string[] } = {}) {
  let q = supabase
    .from("projetos_video")
    .select("*, produto:produtos(nome, foto_url), personagem:personagens(nome, imagem_base_url), cenas:cenas_video(status, video_url, ordem)")
    .order("criado_em", { ascending: false });
  if (opcoes.ids) q = q.in("id", opcoes.ids.length ? opcoes.ids : ["00000000-0000-0000-0000-000000000000"]);
  if (opcoes.limite) q = q.limit(opcoes.limite);
  const { data } = await q;
  const lista = (data ?? []) as Omit<VideoLista, "miniatura" | "primeiraCena">[];
  const primeiras = lista.map((v) => [...v.cenas].sort((a, b) => a.ordem - b.ordem).find((c) => c.status === "pronta")?.video_url ?? null);
  const assinar = await urlsAssinadas([
    ...lista.map((v) => v.produto?.foto_url ?? v.personagem?.imagem_base_url),
    ...primeiras,
  ]);
  return lista.map((v, i) => ({
    ...v,
    miniatura: assinar(v.produto?.foto_url ?? v.personagem?.imagem_base_url),
    primeiraCena: assinar(primeiras[i]),
  })) as VideoLista[];
}
