import { NextResponse } from "next/server";
import { atualizarCenasEmAndamento } from "@/lib/geracao";
import { cronAutorizado } from "@/lib/cron";

export const maxDuration = 60; // limite seguro em qualquer plano da Vercel
export const dynamic = "force-dynamic";

/** Req. 42: consulta periódica dos jobs de vídeo (rodar a cada 1 minuto). */
async function handler(req: Request) {
  if (!cronAutorizado(req)) return NextResponse.json({ erro: "não autorizado" }, { status: 401 });
  const verificadas = await atualizarCenasEmAndamento();
  return NextResponse.json({ ok: true, verificadas });
}
export { handler as GET, handler as POST };
