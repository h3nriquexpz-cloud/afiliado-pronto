import { NextResponse } from "next/server";
import { rodarTarefaDiaria } from "@/lib/alertas";
import { cronAutorizado } from "@/lib/cron";

export const maxDuration = 60; // limite seguro em qualquer plano da Vercel
export const dynamic = "force-dynamic";

/** Req. 33: rodar 1x por dia (ex.: 07:00). */
async function handler(req: Request) {
  if (!cronAutorizado(req)) return NextResponse.json({ erro: "não autorizado" }, { status: 401 });
  const resumo = await rodarTarefaDiaria();
  return NextResponse.json({ ok: true, resumo });
}
export { handler as GET, handler as POST };
