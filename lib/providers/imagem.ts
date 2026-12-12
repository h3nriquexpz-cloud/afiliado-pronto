import "server-only";
import { env } from "@/lib/env";

export interface ImagemGerada {
  bytes: Buffer;
  tipo: string;
}

/** Gera a imagem base do personagem (Imagen via Gemini API) ou uma imagem simulada. */
export async function gerarImagensPersonagem(prompt: string, quantidade = 2): Promise<ImagemGerada[]> {
  const promptFinal = `${prompt}. Retrato vertical realista, pessoa olhando para a câmera, enquadramento do peito para cima, fundo do cenário levemente desfocado, luz natural, sem texto.`;

  if (!env.googleKey) return Array.from({ length: quantidade }, (_, i) => imagemSimulada(prompt, i));

  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${env.imagemModelo}:predict`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": env.googleKey },
      body: JSON.stringify({
        instances: [{ prompt: promptFinal }],
        parameters: { sampleCount: quantidade, aspectRatio: "9:16" },
      }),
    },
  );
  const corpo = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Falha ao gerar imagem: ${corpo?.error?.message ?? r.statusText}`);
  const preds: { bytesBase64Encoded?: string; mimeType?: string }[] = corpo.predictions ?? [];
  const imagens = preds
    .filter((p) => p.bytesBase64Encoded)
    .map((p) => ({ bytes: Buffer.from(p.bytesBase64Encoded!, "base64"), tipo: p.mimeType ?? "image/png" }));
  if (!imagens.length) throw new Error("O gerador de imagem não devolveu resultado. Ajuste a descrição e tente de novo.");
  return imagens;
}

function imagemSimulada(prompt: string, i: number): ImagemGerada {
  const cores = ["#0F766E", "#F97316", "#0EA5E9", "#A855F7"];
  const cor = cores[i % cores.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="576" height="1024" viewBox="0 0 576 1024">
<rect width="576" height="1024" fill="${cor}"/><circle cx="288" cy="400" r="150" fill="#fff" opacity=".9"/>
<rect x="128" y="580" width="320" height="300" rx="160" fill="#fff" opacity=".9"/>
<text x="288" y="960" font-family="Inter,sans-serif" font-size="28" fill="#fff" text-anchor="middle">Prévia simulada ${i + 1}</text>
<text x="288" y="80" font-family="Inter,sans-serif" font-size="20" fill="#fff" text-anchor="middle">${prompt.slice(0, 40).replace(/[<&>]/g, "")}</text></svg>`;
  return { bytes: Buffer.from(svg), tipo: "image/svg+xml" };
}
