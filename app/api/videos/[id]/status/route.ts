import { NextResponse } from "next/server";
import { usuarioDaRequisicao } from "@/lib/supabase/server";
import { atualizarCenasEmAndamento } from "@/lib/geracao";
import { erro, tratarErro } from "@/lib/api";

export const maxDuration = 60; // limite seguro em qualquer plano da Vercel

/** Consulta o provedor para as cenas em andamento deste vídeo (a tela chama enquanto houver cena gerando). */
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const ctx = await usuarioDaRequisicao();
  if (!ctx) return erro("Faça login para continuar.", 401);
  const { data: projeto } = await ctx.supabase.from("projetos_video").select("id").eq("id", params.id).single();
  if (!projeto) return erro("Vídeo não encontrado.", 404);
  try {
    const n = await atualizarCenasEmAndamento({ projetoId: params.id });
    return NextResponse.json({ verificadas: n });
  } catch (e) {
    return tratarErro(e);
  }
}
