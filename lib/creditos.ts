import "server-only";
import { criarClienteAdmin } from "@/lib/supabase/server";
import { env } from "@/lib/env";

export class SaldoInsuficienteError extends Error {
  constructor() {
    super("Saldo de créditos insuficiente.");
  }
}

type Tipo = "compra" | "mensalidade" | "uso" | "estorno" | "ajuste";

/**
 * Única forma de mexer no saldo. Executa a função SQL aplicar_movimento_credito,
 * que trava a linha do perfil, valida o saldo e grava o extrato na mesma transação.
 */
export async function movimentarCreditos(params: {
  userId: string;
  tipo: Tipo;
  quantidade: number; // positivo entra, negativo sai
  projetoId?: string | null;
  descricao?: string;
}): Promise<number> {
  const admin = criarClienteAdmin();
  const { data, error } = await admin.rpc("aplicar_movimento_credito", {
    p_user_id: params.userId,
    p_tipo: params.tipo,
    p_quantidade: params.quantidade,
    p_projeto_id: params.projetoId ?? null,
    p_descricao: params.descricao ?? null,
  });
  if (error) {
    if (error.message.includes("saldo_insuficiente")) throw new SaldoInsuficienteError();
    throw new Error(error.message);
  }
  const saldo = data as number;
  if (params.quantidade < 0) await avisarSeCreditosBaixos(params.userId, saldo);
  return saldo;
}

export const debitar = (userId: string, qtd: number, descricao: string, projetoId?: string) =>
  movimentarCreditos({ userId, tipo: "uso", quantidade: -Math.abs(qtd), descricao, projetoId });

export const estornar = (userId: string, qtd: number, descricao: string, projetoId?: string) =>
  movimentarCreditos({ userId, tipo: "estorno", quantidade: Math.abs(qtd), descricao, projetoId });

export function custoEstimado(qtdCenas: number) {
  return qtdCenas * env.creditosPorCena;
}

/** Req. 32: alerta de créditos baixos (no máximo 1 não lido por vez). */
export async function avisarSeCreditosBaixos(userId: string, saldo: number) {
  if (saldo >= env.limiteCreditosBaixos) return;
  const admin = criarClienteAdmin();
  const { count } = await admin
    .from("alertas")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("tipo", "creditos_baixos")
    .eq("lido", false);
  if ((count ?? 0) > 0) return;
  await admin.from("alertas").insert({
    user_id: userId,
    tipo: "creditos_baixos",
    mensagem: `Seus créditos estão acabando: restam ${saldo}. Compre mais para continuar criando vídeos.`,
  });
}
