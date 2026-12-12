import { NextResponse } from "next/server";
import { usuarioDaRequisicao } from "@/lib/supabase/server";
import { criarClienteAdmin } from "@/lib/supabase/server";
import { BUCKET } from "@/lib/storage";
import { erro } from "@/lib/api";

/** Req. 27: baixar uma cena (URL assinada com nome de arquivo). */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const ctx = await usuarioDaRequisicao();
  if (!ctx) return erro("Faça login para continuar.", 401);
  const { data: cena } = await ctx.supabase.from("cenas_video").select("ordem, video_url, status").eq("id", params.id).single();
  if (!cena || cena.status !== "pronta" || !cena.video_url) return erro("Cena não disponível para download.", 404);
  const { data } = await criarClienteAdmin()
    .storage.from(BUCKET)
    .createSignedUrl(cena.video_url, 600, { download: `cena-${cena.ordem}.mp4` });
  if (!data?.signedUrl) return erro("Não foi possível gerar o link.", 500);
  return NextResponse.redirect(data.signedUrl);
}
