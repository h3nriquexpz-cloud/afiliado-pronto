import "server-only";
import { z } from "zod";
import { gerarJson, claudeDisponivel } from "@/lib/ai/claude";
import { moeda } from "@/lib/format";
import type { Personagem, Produto, Roteiro } from "@/types";

export const DURACAO_CENA = 8;
const BLOCOS = ["gancho", "demonstracao", "diferenciais", "urgencia", "chamada_final"] as const;

const SYSTEM = `Você escreve roteiros curtos de vídeo vertical (TikTok/Reels) para afiliados brasileiros.
O vídeo é falado por um personagem virtual de IA, olhando para a câmera, tom de amiga dando uma dica.

Estrutura obrigatória, nesta ordem: gancho, demonstração, diferenciais, urgência, chamada final.
Agrupe esses 5 blocos em cenas de exatamente 8 segundos cada (entre 3 e 5 cenas). Uma cena pode juntar
blocos vizinhos. Cada fala precisa caber em 8 segundos falados: no máximo 20 palavras.

Regras que você nunca quebra:
- Use SOMENTE os dados do produto informados. Não invente benefícios, materiais, medidas, números,
  depoimentos, garantias, prazos de entrega ou promessas de resultado.
- Se um dado não foi informado, não fale dele. Prefira descrever o que se vê no produto.
- Nada de alegações de saúde, emagrecimento, cura ou tratamento.
- Urgência só pode citar promoção se houver data de fim informada; caso contrário, use urgência
  leve e honesta ("vale dar uma olhada", "corre ver no link").
- Português do Brasil natural, frases curtas, sem gírias forçadas, sem emojis nas falas.

Para cada cena, escreva também "prompt_visual" em inglês para um gerador de vídeo: descreva o
personagem (mantendo a mesma aparência), o cenário, a ação, o enquadramento vertical 9:16 e como o
produto aparece. Não descreva o produto além do que os dados e a foto mostram.

Gere também uma legenda para o post (até 300 caracteres, sem prometer resultado, terminando
com chamada para o link) e de 5 a 8 hashtags relevantes sem o símbolo #.`;

const jsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["cenas", "legenda", "hashtags"],
  properties: {
    cenas: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["ordem", "blocos", "fala", "prompt_visual"],
        properties: {
          ordem: { type: "integer" },
          blocos: { type: "array", items: { type: "string", enum: [...BLOCOS] } },
          fala: { type: "string" },
          prompt_visual: { type: "string" },
        },
      },
    },
    legenda: { type: "string" },
    hashtags: { type: "array", items: { type: "string" } },
  },
};

const validador = z.object({
  cenas: z
    .array(
      z.object({
        ordem: z.number().int(),
        blocos: z.array(z.enum(BLOCOS)).min(1),
        fala: z.string().min(1),
        prompt_visual: z.string().min(1),
      }),
    )
    .min(1)
    .max(6),
  legenda: z.string(),
  hashtags: z.array(z.string()),
});

export function dadosDoProduto(p: Produto) {
  const linhas = [
    `Nome: ${p.nome}`,
    p.categoria && `Categoria: ${p.categoria}`,
    p.preco_centavos != null && `Preço: ${moeda(p.preco_centavos)}`,
    p.vendidos != null && `Vendidos: ${p.vendidos}`,
    p.nota != null && `Nota: ${p.nota} de 5`,
    p.avaliacoes != null && `Avaliações: ${p.avaliacoes}`,
    p.promo_fim && `Promoção termina em: ${new Date(p.promo_fim).toLocaleString("pt-BR")}`,
  ];
  return linhas.filter(Boolean).join("\n");
}

function dadosDoPersonagem(c: Personagem) {
  return [
    `Nome: ${c.nome}`,
    c.descricao && `Personalidade: ${c.descricao}`,
    c.prompt_imagem && `Aparência: ${c.prompt_imagem}`,
    c.cenario && `Cenário: ${c.cenario}`,
    c.estilo_voz && `Voz: ${c.estilo_voz}`,
    `Idioma das falas: ${c.idioma}`,
  ]
    .filter(Boolean)
    .join("\n");
}

function limparHashtags(h: string[]) {
  return Array.from(new Set(h.map((t) => t.replace(/^#+/, "").replace(/\s+/g, "").trim()).filter(Boolean))).slice(0, 8);
}

export async function gerarRoteiro(params: {
  produto: Produto;
  personagem: Personagem;
  /** Req. 29: reaproveitar a estrutura de um roteiro favorito */
  roteiroModelo?: Roteiro | null;
}): Promise<Roteiro> {
  if (!claudeDisponivel()) return roteiroSimulado(params.produto, params.personagem);

  const partes = [
    `## Produto (dados reais — use somente isto)\n${dadosDoProduto(params.produto)}`,
    `## Personagem\n${dadosDoPersonagem(params.personagem)}`,
  ];
  if (params.roteiroModelo) {
    partes.push(
      `## Roteiro modelo (reaproveite o ritmo, a estrutura e o estilo das falas, mas troque todo o conteúdo para o novo produto; não copie nenhum dado do produto antigo)\n` +
        params.roteiroModelo.cenas.map((c) => `Cena ${c.ordem} [${c.blocos.join(", ")}]: ${c.fala}`).join("\n"),
    );
  }

  const r = await gerarJson({
    system: SYSTEM,
    content: partes.join("\n\n"),
    jsonSchema,
    validador,
  });

  return {
    cenas: r.cenas
      .sort((a, b) => a.ordem - b.ordem)
      .map((c, i) => ({ ...c, ordem: i + 1, fala: c.fala.trim() })),
    legenda: r.legenda.trim(),
    hashtags: limparHashtags(r.hashtags),
  };
}

/** Usado em desenvolvimento quando não há ANTHROPIC_API_KEY. Só usa dados reais do produto. */
function roteiroSimulado(p: Produto, c: Personagem): Roteiro {
  const visual = (acao: string) =>
    `${c.prompt_imagem ?? "Friendly Brazilian woman"}, ${c.cenario ?? "bright home"}, ${acao}, vertical 9:16, natural light, handheld smartphone style`;
  return {
    cenas: [
      { ordem: 1, blocos: ["gancho"], fala: `Olha esse achado que eu encontrei: ${p.nome}.`, prompt_visual: visual("talking to camera, holding the product, surprised expression") },
      { ordem: 2, blocos: ["demonstracao", "diferenciais"], fala: `Dá uma olhada de perto. ${p.nota ? `Nota ${p.nota.toLocaleString("pt-BR")} de 5` : "Bem prático"}${p.vendidos ? ` e mais de ${p.vendidos.toLocaleString("pt-BR")} vendidos.` : "."}`, prompt_visual: visual("close-up showing the product details") },
      { ordem: 3, blocos: ["urgencia", "chamada_final"], fala: `${p.preco_centavos ? `Tá saindo por ${moeda(p.preco_centavos)}. ` : ""}O link tá aqui embaixo, corre ver.`, prompt_visual: visual("pointing down to the link, smiling") },
    ],
    legenda: `${p.nome}: achei e vim mostrar. Confere os detalhes no link!`,
    hashtags: limparHashtags(["achadinhos", "tiktokshop", (p.categoria ?? "dica").toLowerCase(), "achados", "comprinhas"]),
  };
}
