import { NextResponse } from "next/server";
import { SaldoInsuficienteError } from "@/lib/creditos";

export function erro(mensagem: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ erro: mensagem, ...extra }, { status });
}

export function tratarErro(e: unknown) {
  if (e instanceof SaldoInsuficienteError) {
    return erro("Você não tem créditos suficientes. Compre mais créditos para continuar.", 402, { codigo: "saldo_insuficiente" });
  }
  console.error(e);
  return erro((e as Error)?.message || "Erro inesperado. Tente novamente.", 500);
}
