import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { env } from "@/lib/env";

/* ------------------------------------------------------------------ */
/* Interface única de provedor de vídeo. Troque a implementação em     */
/* obterProvedorVideo() sem mexer no resto do sistema.                 */
/* ------------------------------------------------------------------ */

export interface ImagemRef {
  base64: string;
  tipo: string; // mime
}

export interface GerarCenaInput {
  promptVisual: string;
  fala: string;
  imagemReferencia?: ImagemRef | null; // imagem base do personagem
  imagemProduto?: ImagemRef | null; // foto oficial do produto (req. 25)
  duracao: number;
  formato: "9:16";
  idioma?: string;
  estiloVoz?: string | null;
}

export type StatusJob = "gerando" | "pronta" | "erro";

export interface ResultadoJob {
  status: StatusJob;
  url?: string;
  erro?: string;
}

export interface VideoProvider {
  nome: string;
  gerarCena(input: GerarCenaInput): Promise<{ jobId: string }>;
  consultarJob(jobId: string): Promise<ResultadoJob>;
  /** Baixa o arquivo final (alguns provedores exigem autenticação no download). */
  baixarVideo(url: string): Promise<{ bytes: Buffer; tipo: string }>;
}

/* ------------------------------ Veo 3.1 ------------------------------ */

const GEMINI = "https://generativelanguage.googleapis.com/v1beta";

class VeoProvider implements VideoProvider {
  nome = "veo";
  constructor(private apiKey: string, private modelo: string) {}

  private montarPrompt(i: GerarCenaInput) {
    const idioma = i.idioma === "pt-BR" || !i.idioma ? "Brazilian Portuguese" : i.idioma;
    return [
      i.promptVisual,
      `The same person from the reference image speaks directly to the camera in ${idioma}${i.estiloVoz ? ` (voice: ${i.estiloVoz})` : ""}, saying exactly: "${i.fala}"`,
      i.imagemProduto ? "The product must look exactly like the product reference image (same shape, color and packaging)." : "",
      "Vertical 9:16 smartphone video, realistic, no on-screen text, no subtitles, no logos.",
    ]
      .filter(Boolean)
      .join("\n");
  }

  async gerarCena(i: GerarCenaInput) {
    const referencias = [i.imagemReferencia, i.imagemProduto]
      .filter((r): r is ImagemRef => !!r)
      .map((r) => ({ image: { bytesBase64Encoded: r.base64, mimeType: r.tipo }, referenceType: "asset" }));

    const instancia: Record<string, unknown> = { prompt: this.montarPrompt(i) };
    if (referencias.length) instancia.referenceImages = referencias;

    const r = await fetch(`${GEMINI}/models/${this.modelo}:predictLongRunning`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": this.apiKey },
      body: JSON.stringify({
        instances: [instancia],
        parameters: { aspectRatio: "9:16", durationSeconds: i.duracao, resolution: "720p" },
      }),
    });
    const corpo = await r.json().catch(() => ({}));
    if (!r.ok || !corpo.name) {
      throw new Error(`Veo recusou a cena: ${corpo?.error?.message ?? r.statusText}`);
    }
    return { jobId: corpo.name as string };
  }

  async consultarJob(jobId: string): Promise<ResultadoJob> {
    const r = await fetch(`${GEMINI}/${jobId}`, { headers: { "x-goog-api-key": this.apiKey }, cache: "no-store" });
    const op = await r.json().catch(() => ({}));
    if (!r.ok) return { status: "erro", erro: op?.error?.message ?? `HTTP ${r.status}` };
    if (!op.done) return { status: "gerando" };
    if (op.error) return { status: "erro", erro: op.error.message };
    const resp = op.response?.generateVideoResponse;
    const uri: string | undefined = resp?.generatedSamples?.[0]?.video?.uri;
    if (!uri) {
      const motivo = resp?.raiMediaFilteredReasons?.[0];
      return { status: "erro", erro: motivo ? `Bloqueado pelo filtro do provedor: ${motivo}` : "O provedor não devolveu o vídeo." };
    }
    return { status: "pronta", url: uri };
  }

  async baixarVideo(url: string) {
    const r = await fetch(url, { headers: { "x-goog-api-key": this.apiKey }, redirect: "follow" });
    if (!r.ok) throw new Error(`Falha ao baixar vídeo do Veo (HTTP ${r.status})`);
    return { bytes: Buffer.from(await r.arrayBuffer()), tipo: "video/mp4" };
  }
}

/* ------------- Simulado: para desenvolver sem gastar créditos ------------- */

// MP4 de 8s em public/ — o modo simulado não depende de rede nem gasta créditos de API
const VIDEO_EXEMPLO = "simulado://cena-simulada.mp4";

class ProvedorSimulado implements VideoProvider {
  nome = "simulado";
  async gerarCena() {
    return { jobId: `sim_${Date.now()}_${Math.random().toString(36).slice(2, 8)}` };
  }
  async consultarJob(jobId: string): Promise<ResultadoJob> {
    const inicio = Number(jobId.split("_")[1]);
    if (Date.now() - inicio < 15_000) return { status: "gerando" };
    return { status: "pronta", url: VIDEO_EXEMPLO };
  }
  async baixarVideo(url: string) {
    const arquivo = url.replace("simulado://", "");
    try {
      const bytes = await readFile(path.join(process.cwd(), "public", arquivo));
      return { bytes, tipo: "video/mp4" };
    } catch {
      // na Vercel os arquivos de public/ ficam na CDN, não no disco da função
      const r = await fetch(`${env.appUrl}/${arquivo}`);
      if (!r.ok) throw new Error("Falha ao baixar vídeo de exemplo");
      return { bytes: Buffer.from(await r.arrayBuffer()), tipo: "video/mp4" };
    }
  }
}

export function obterProvedorVideo(): VideoProvider {
  if (env.videoProvedor === "veo") {
    if (!env.googleKey) throw new Error("GOOGLE_API_KEY não configurada para o Veo.");
    return new VeoProvider(env.googleKey, env.veoModelo);
  }
  return new ProvedorSimulado();
}
