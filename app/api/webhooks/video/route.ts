import { NextResponse } from "next/server";
import { criarClienteAdmin } from "@/lib/supabase/server";
import { concluirCena, atualizarCena } from "@/lib/geracao";
import { env } from "@/lib/env";

/**
 * Req. 42: webhook genérico do provedor de vídeo.
 * Corpo: { jobId, status?: "pronta" | "erro", url?, erro? }. Autenticação: header x-webhook-secret.
 * Se o corpo não trouxer o resultado, consultamos o provedor (mais seguro).
 */
export async function POST(req: Request) {
  if (!env.webhookVideoSecret || req.headers.get("x-webhook-secret") !== env.webhookVideoSecret) {
    return NextResponse.json({ erro: "não autorizado" }, { status: 401 });
  }
  const corpo = await req.json().catch(() => null);
  const jobId: string | undefined = corpo?.jobId;
  if (!jobId) return NextResponse.json({ erro: "jobId ausente" }, { status: 400 });

  const admin = criarClienteAdmin();
  const { data: cena } = await admin
    .from("cenas_video")
    .select("id, projeto_id, ordem, provedor_job_id, duracao_seg, status")
    .eq("provedor_job_id", jobId)
    .maybeSingle();
  if (!cena || cena.status !== "gerando") return NextResponse.json({ ignorado: true });

  if (corpo.status === "pronta" && corpo.url) await concluirCena(cena, { url: corpo.url });
  else if (corpo.status === "erro") await concluirCena(cena, { erro: corpo.erro ?? "Falha no provedor" });
  else await atualizarCena(cena);

  return NextResponse.json({ ok: true });
}
