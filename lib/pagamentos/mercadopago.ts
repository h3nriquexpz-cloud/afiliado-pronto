import "server-only";
import crypto from "node:crypto";
import { env } from "@/lib/env";
import { criarClienteAdmin } from "@/lib/supabase/server";
import { movimentarCreditos } from "@/lib/creditos";

const API = "https://api.mercadopago.com";

export function pagamentoDisponivel() {
  return !!env.mercadoPagoToken;
}

/** Checkout Pro do Mercado Pago: aceita Pix e cartão na mesma tela. */
export async function criarCheckout(params: {
  pagamentoId: string;
  titulo: string;
  valorCentavos: number;
  email?: string | null;
}): Promise<string> {
  const r = await fetch(`${API}/checkout/preferences`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.mercadoPagoToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      items: [{ title: params.titulo, quantity: 1, unit_price: params.valorCentavos / 100, currency_id: "BRL" }],
      external_reference: params.pagamentoId,
      payer: params.email ? { email: params.email } : undefined,
      notification_url: `${env.appUrl}/api/webhooks/pagamento`,
      back_urls: {
        success: `${env.appUrl}/creditos?pagamento=sucesso`,
        pending: `${env.appUrl}/creditos?pagamento=pendente`,
        failure: `${env.appUrl}/creditos?pagamento=falhou`,
      },
      auto_return: "approved",
      payment_methods: { excluded_payment_types: [{ id: "ticket" }], installments: 1 },
      statement_descriptor: "AFILIADOPRONTO",
    }),
  });
  const corpo = await r.json().catch(() => ({}));
  if (!r.ok || !corpo.init_point) throw new Error(`Mercado Pago: ${corpo?.message ?? r.statusText}`);
  return corpo.init_point as string;
}

/** Valida o cabeçalho x-signature do webhook (se MERCADOPAGO_WEBHOOK_SECRET estiver configurado). */
export function assinaturaValida(headers: Headers, dataId: string): boolean {
  if (!env.mercadoPagoWebhookSecret) return true;
  const assinatura = headers.get("x-signature") ?? "";
  const requestId = headers.get("x-request-id") ?? "";
  const partes = Object.fromEntries(assinatura.split(",").map((p) => p.trim().split("=") as [string, string]));
  if (!partes.ts || !partes.v1) return false;
  const manifesto = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${partes.ts};`;
  const esperado = crypto.createHmac("sha256", env.mercadoPagoWebhookSecret).update(manifesto).digest("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(esperado), Buffer.from(partes.v1));
  } catch {
    return false;
  }
}

export async function consultarPagamentoMP(id: string) {
  const r = await fetch(`${API}/v1/payments/${id}`, {
    headers: { Authorization: `Bearer ${env.mercadoPagoToken}` },
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`Pagamento ${id} não encontrado no Mercado Pago`);
  return (await r.json()) as { id: number; status: string; external_reference: string | null; transaction_amount: number };
}

/** Idempotente: só a primeira confirmação credita. */
export async function confirmarPagamento(pagamentoId: string, referenciaExterna: string, valorPagoCentavos?: number) {
  const admin = criarClienteAdmin();
  const { data: pg } = await admin
    .from("pagamentos")
    .update({ status: "pago", referencia_externa: referenciaExterna, processado_em: new Date().toISOString() })
    .eq("id", pagamentoId)
    .eq("status", "pendente")
    .select("*")
    .maybeSingle();
  if (!pg) return false; // já processado ou inexistente

  if (valorPagoCentavos != null && valorPagoCentavos < pg.valor_centavos) {
    await admin.from("pagamentos").update({ status: "falhou" }).eq("id", pg.id);
    throw new Error("Valor pago menor que o esperado");
  }

  if (pg.tipo === "plano" && pg.plano_id) {
    const renova = new Date();
    renova.setMonth(renova.getMonth() + 1);
    await admin.from("profiles").update({ plano_id: pg.plano_id, plano_renova_em: renova.toISOString() }).eq("id", pg.user_id);
    await movimentarCreditos({ userId: pg.user_id, tipo: "mensalidade", quantidade: pg.creditos, descricao: "Créditos do plano (pagamento confirmado)" });
  } else {
    await movimentarCreditos({ userId: pg.user_id, tipo: "compra", quantidade: pg.creditos, descricao: `Compra de ${pg.creditos} créditos` });
  }
  return true;
}

export async function marcarPagamentoFalho(pagamentoId: string, referenciaExterna: string, status: "falhou" | "estornado") {
  const admin = criarClienteAdmin();
  await admin.from("pagamentos").update({ status, referencia_externa: referenciaExterna }).eq("id", pagamentoId).eq("status", "pendente");
}
