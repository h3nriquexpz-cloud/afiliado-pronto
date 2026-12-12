import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { z } from "zod";
import { env } from "@/lib/env";

let cliente: Anthropic | null = null;

export function claudeDisponivel() {
  return !!env.anthropicKey;
}

function obterCliente() {
  if (!env.anthropicKey) throw new Error("ANTHROPIC_API_KEY não configurada no servidor.");
  cliente ??= new Anthropic({ apiKey: env.anthropicKey });
  return cliente;
}

/**
 * Chamada ao Claude com saída JSON estruturada (output_config.format) validada por Zod.
 * Usa fallback do lado do servidor caso o modelo recuse a solicitação.
 */
export async function gerarJson<T>(params: {
  system: string;
  content: Anthropic.Beta.Messages.BetaContentBlockParam[] | string;
  jsonSchema: Record<string, unknown>;
  validador: z.ZodType<T>;
  esforco?: "low" | "medium" | "high";
  maxTokens?: number;
}): Promise<T> {
  const client = obterCliente();
  const resposta = await client.beta.messages.create({
    model: env.claudeModelo,
    max_tokens: params.maxTokens ?? 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: params.system,
    output_config: {
      effort: params.esforco ?? "medium",
      format: { type: "json_schema", schema: params.jsonSchema },
    },
    messages: [{ role: "user", content: params.content }],
  });

  if (resposta.stop_reason === "refusal") {
    throw new Error("A IA não conseguiu processar este pedido. Revise os dados e tente de novo.");
  }
  if (resposta.stop_reason === "max_tokens") {
    throw new Error("A resposta da IA ficou longa demais. Tente novamente.");
  }

  const texto = resposta.content
    .filter((b): b is Anthropic.Beta.Messages.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");

  let bruto: unknown;
  try {
    bruto = JSON.parse(texto);
  } catch {
    throw new Error("A IA devolveu um formato inesperado. Tente novamente.");
  }
  const r = params.validador.safeParse(bruto);
  if (!r.success) throw new Error("A IA devolveu dados incompletos. Tente novamente.");
  return r.data;
}
