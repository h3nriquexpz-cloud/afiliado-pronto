import { NextResponse } from "next/server";
import { usuarioDaRequisicao } from "@/lib/supabase/server";
import { iniciarGeracao } from "@/lib/geracao";
import { erro, tratarErro } from "@/lib/api";

export const maxDuration = 60; // limite seguro em qualquer plano da Vercel

/** Req. 20/21/35/38: confirmação já feita na tela; aqui debita e envia cada cena. */
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const ctx = await usuarioDaRequisicao();
  if (!ctx) return erro("Faça login para continuar.", 401);
  try {
    const r = await iniciarGeracao(params.id, ctx.user.id);
    return NextResponse.json(r);
  } catch (e) {
    return tratarErro(e);
  }
}
