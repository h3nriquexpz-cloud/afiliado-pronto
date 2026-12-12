import { NextResponse } from "next/server";
import { usuarioDaRequisicao } from "@/lib/supabase/server";
import { refazerCena } from "@/lib/geracao";
import { erro, tratarErro } from "@/lib/api";

export const maxDuration = 60; // limite seguro em qualquer plano da Vercel

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const ctx = await usuarioDaRequisicao();
  if (!ctx) return erro("Faça login para continuar.", 401);
  try {
    await refazerCena(params.id, ctx.user.id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return tratarErro(e);
  }
}
