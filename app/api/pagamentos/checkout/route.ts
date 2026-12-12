import { NextResponse } from "next/server";
import { z } from "zod";
import { usuarioDaRequisicao, criarClienteAdmin } from "@/lib/supabase/server";
import { criarCheckout, pagamentoDisponivel, confirmarPagamento } from "@/lib/pagamentos/mercadopago";
import { PACOTES_CREDITOS } from "@/lib/pagamentos/pacotes";
import { env } from "@/lib/env";
import { erro, tratarErro } from "@/lib/api";

const corpo = z.discriminatedUnion("tipo", [
  z.object({ tipo: z.literal("creditos"), pacoteId: z.string() }),
  z.object({ tipo: z.literal("plano"), planoId: z.string().uuid() }),
]);

/** Req. 37: compra de créditos avulsos ou assinatura mensal do plano (Pix ou cartão). */
export async function POST(req: Request) {
  const ctx = await usuarioDaRequisicao();
  if (!ctx) return erro("Faça login para continuar.", 401);
  const parsed = corpo.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return erro("Escolha o que deseja comprar.");
  const { user } = ctx;
  const admin = criarClienteAdmin();

  let titulo: string, valor: number, creditos: number, planoId: string | null = null;
  if (parsed.data.tipo === "creditos") {
    const id = parsed.data.pacoteId;
    const pacote = PACOTES_CREDITOS.find((p) => p.id === id);
    if (!pacote) return erro("Pacote inválido.");
    titulo = `${pacote.creditos} créditos — Afiliado Pronto`;
    valor = pacote.preco_centavos;
    creditos = pacote.creditos;
  } else {
    const { data: plano } = await admin.from("planos").select("*").eq("id", parsed.data.planoId).eq("ativo", true).single();
    if (!plano || plano.preco_centavos <= 0) return erro("Plano inválido.");
    titulo = `Plano ${plano.nome} (1 mês) — Afiliado Pronto`;
    valor = plano.preco_centavos;
    creditos = plano.creditos_mensais;
    planoId = plano.id;
  }

  try {
    const { data: pg, error } = await admin
      .from("pagamentos")
      .insert({ user_id: user.id, provedor: pagamentoDisponivel() ? "mercadopago" : "simulado", valor_centavos: valor, tipo: parsed.data.tipo, plano_id: planoId, creditos })
      .select("id")
      .single();
    if (error || !pg) throw new Error("Não foi possível iniciar o pagamento.");

    if (!pagamentoDisponivel()) {
      // Sem gateway configurado: só em desenvolvimento confirmamos na hora
      if (process.env.NODE_ENV === "production") throw new Error("Pagamentos ainda não estão configurados.");
      await confirmarPagamento(pg.id, `simulado-${pg.id}`);
      return NextResponse.json({ url: `${env.appUrl}/creditos?pagamento=sucesso` });
    }

    const url = await criarCheckout({ pagamentoId: pg.id, titulo, valorCentavos: valor, email: user.email });
    return NextResponse.json({ url });
  } catch (e) {
    return tratarErro(e);
  }
}
