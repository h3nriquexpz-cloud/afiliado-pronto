import type { Produto } from "@/types";

export const NOTA_MINIMA = 4.3;
export const AVALIACOES_MINIMAS = 50;
export const HORAS_PROMO = 48;

export const CATEGORIAS = ["Casa", "Cozinha", "Beleza", "Moda", "Eletrônicos", "Pet", "Saúde e bem-estar", "Infantil", "Outros"];

export interface Risco {
  nivel: "amarelo" | "vermelho";
  motivos: string[];
}

/** Req. 11: nota < 4,3, poucas avaliações ou promoção acabando em < 48h. */
export function calcularRisco(
  p: Pick<Produto, "nota" | "avaliacoes" | "promo_fim">,
  agora: Date = new Date(),
): Risco | null {
  const motivos: string[] = [];
  let vermelho = false;

  if (p.nota != null && p.nota < NOTA_MINIMA) {
    motivos.push(`Nota ${p.nota.toLocaleString("pt-BR")} (abaixo de 4,3)`);
    if (p.nota < 4.0) vermelho = true;
  }
  if (p.avaliacoes != null && p.avaliacoes < AVALIACOES_MINIMAS) {
    motivos.push(`Poucas avaliações (${p.avaliacoes})`);
  }
  if (p.promo_fim) {
    const horas = (new Date(p.promo_fim).getTime() - agora.getTime()) / 36e5;
    if (horas > 0 && horas < HORAS_PROMO) {
      motivos.push(`Promoção acaba em ${Math.ceil(horas)}h`);
      if (horas < 12) vermelho = true;
    }
  }
  if (motivos.length === 0) return null;
  if (motivos.length >= 2) vermelho = true;
  return { nivel: vermelho ? "vermelho" : "amarelo", motivos };
}

export function textoRisco(r: Risco | null): string | null {
  return r ? r.motivos.join(" · ") : null;
}

/**
 * "vendidos" é acumulado. Compara a velocidade de vendas da última semana
 * (atual − 7 dias atrás) com a da semana anterior (7 − 14 dias atrás).
 */
export function calcularTendencia(
  atual: number | null,
  ha7dias: number | null,
  ha14dias: number | null,
): NonNullable<Produto["tendencia"]> {
  if (atual == null || ha7dias == null) return "estavel";
  const semanaAtual = atual - ha7dias;
  if (ha14dias == null) {
    // só uma semana de histórico: crescimento relativo do acumulado
    return ha7dias > 0 && semanaAtual / ha7dias >= 0.1 ? "subindo" : "estavel";
  }
  const semanaAnterior = ha7dias - ha14dias;
  if (semanaAnterior <= 0) return semanaAtual > 0 ? "subindo" : "estavel";
  const variacao = (semanaAtual - semanaAnterior) / semanaAnterior;
  if (variacao >= 0.15) return "subindo";
  if (variacao <= -0.15) return "caindo";
  return "estavel";
}
