import "server-only";
import { z } from "zod";
import { gerarJson, claudeDisponivel } from "@/lib/ai/claude";
import { CATEGORIAS } from "@/lib/produtos";

export interface DadosExtraidos {
  nome: string | null;
  preco: number | null; // em reais
  comissao_percent: number | null;
  vendidos: number | null;
  nota: number | null;
  avaliacoes: number | null;
  categoria: string | null;
  promo_fim: string | null; // ISO
  observacoes: string | null;
}

const SYSTEM = `Você lê prints (capturas de tela) de páginas de produto de lojas online, como o TikTok Shop,
e extrai os dados visíveis. Regras:
- Extraia SOMENTE o que está escrito na imagem. Se um dado não aparece, devolva null. Nunca estime.
- preco: o preço atual em reais (número, ex.: 49.9). Se houver preço riscado, use o menor (atual).
- vendidos: número de unidades vendidas ("2,3 mil vendidos" = 2300).
- nota: de 0 a 5 com uma casa decimal. avaliacoes: quantidade de avaliações.
- comissao_percent: só se a comissão de afiliado estiver visível.
- promo_fim: data/hora ISO 8601 do fim da promoção se houver contagem regressiva ou data; senão null.
  A data e hora atual será informada para converter contagens regressivas.
- categoria: uma destas: ${CATEGORIAS.join(", ")}.
- observacoes: avisos curtos sobre partes ilegíveis, ou null.`;

const numeroOuNulo = { anyOf: [{ type: "number" }, { type: "null" }] };
const textoOuNulo = { anyOf: [{ type: "string" }, { type: "null" }] };

const jsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["nome", "preco", "comissao_percent", "vendidos", "nota", "avaliacoes", "categoria", "promo_fim", "observacoes"],
  properties: {
    nome: textoOuNulo,
    preco: numeroOuNulo,
    comissao_percent: numeroOuNulo,
    vendidos: { anyOf: [{ type: "integer" }, { type: "null" }] },
    nota: numeroOuNulo,
    avaliacoes: { anyOf: [{ type: "integer" }, { type: "null" }] },
    categoria: textoOuNulo,
    promo_fim: textoOuNulo,
    observacoes: textoOuNulo,
  },
};

const validador = z.object({
  nome: z.string().nullable(),
  preco: z.number().nullable(),
  comissao_percent: z.number().nullable(),
  vendidos: z.number().int().nullable(),
  nota: z.number().min(0).max(5).nullable(),
  avaliacoes: z.number().int().nullable(),
  categoria: z.string().nullable(),
  promo_fim: z.string().nullable(),
  observacoes: z.string().nullable(),
});

type TipoImagem = "image/png" | "image/jpeg" | "image/webp" | "image/gif";

export async function lerPrintDeProduto(imagem: { base64: string; tipo: string }, linkUrl?: string | null): Promise<DadosExtraidos> {
  if (!claudeDisponivel()) {
    return {
      nome: null, preco: null, comissao_percent: null, vendidos: null, nota: null,
      avaliacoes: null, categoria: null, promo_fim: null,
      observacoes: "Leitura automática indisponível (ANTHROPIC_API_KEY não configurada). Preencha os campos manualmente.",
    };
  }
  const tipo = (["image/png", "image/jpeg", "image/webp", "image/gif"].includes(imagem.tipo) ? imagem.tipo : "image/png") as TipoImagem;

  const dados = await gerarJson({
    system: SYSTEM,
    esforco: "low",
    maxTokens: 4000,
    jsonSchema,
    validador,
    content: [
      { type: "image", source: { type: "base64", media_type: tipo, data: imagem.base64 } },
      {
        type: "text",
        text: `Data e hora atual: ${new Date().toISOString()}.${linkUrl ? ` Link informado pelo usuário: ${linkUrl}.` : ""} Extraia os dados do produto deste print.`,
      },
    ],
  });

  if (dados.categoria && !CATEGORIAS.includes(dados.categoria)) dados.categoria = "Outros";
  if (dados.promo_fim && Number.isNaN(Date.parse(dados.promo_fim))) dados.promo_fim = null;
  return dados;
}
