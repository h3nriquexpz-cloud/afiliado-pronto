import { NextResponse } from "next/server";
import { criarClienteAdmin } from "@/lib/supabase/server";
import {
  assinaturaValida,
  confirmarPagamento,
  consultarPagamentoMP,
  marcarPagamentoFalho,
  pagamentoDisponivel,
} from "@/lib/pagamentos/mercadopago";
import { movimentarCreditos } from "@/lib/creditos";

/** Req. 44: webhook do Mercado Pago. Sempre reconsulta o pagamento na API (não confia no corpo). */
export async function POST(req: Request) {
  if (!pagamentoDisponivel()) return NextResponse.json({ ok: false }, { status: 503 });
  const url = new URL(req.url);
  const corpo = await req.json().catch(() => ({}));
  const tipo = corpo?.type ?? url.searchParams.get("type") ?? url.searchParams.get("topic");
  const dataId = String(corpo?.data?.id ?? url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? "");
  if (tipo !== "payment" || !dataId) return NextResponse.json({ ignorado: true });

  if (!assinaturaValida(req.headers, dataId)) return NextResponse.json({ erro: "assinatura inválida" }, { status: 401 });

  try {
    const mp = await consultarPagamentoMP(dataId);
    const pagamentoId = mp.external_reference;
    if (!pagamentoId) return NextResponse.json({ ignorado: true });

    if (mp.status === "approved") {
      await confirmarPagamento(pagamentoId, String(mp.id), Math.round(mp.transaction_amount * 100));
    } else if (mp.status === "rejected" || mp.status === "cancelled") {
      await marcarPagamentoFalho(pagamentoId, String(mp.id), "falhou");
    } else if (mp.status === "refunded" || mp.status === "charged_back") {
      const admin = criarClienteAdmin();
      const { data: pg } = await admin
        .from("pagamentos")
        .update({ status: "estornado" })
        .eq("id", pagamentoId)
        .eq("status", "pago")
        .select("user_id, creditos")
        .maybeSingle();
      if (pg) {
        const { data: perfil } = await admin.from("profiles").select("creditos").eq("id", pg.user_id).single();
        const retirar = Math.min(pg.creditos, perfil?.creditos ?? 0);
        if (retirar > 0) {
          await movimentarCreditos({ userId: pg.user_id, tipo: "ajuste", quantidade: -retirar, descricao: "Pagamento estornado no Mercado Pago" });
        }
      }
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("webhook pagamento", e);
    return NextResponse.json({ erro: "falha ao processar" }, { status: 500 });
  }
}
