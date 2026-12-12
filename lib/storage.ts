import "server-only";
import { criarClienteAdmin } from "@/lib/supabase/server";

export const BUCKET = "midia";
const UMA_HORA = 60 * 60;

/**
 * No banco guardamos o caminho dentro do bucket (ex.: "<user>/cenas/abc.mp4").
 * URLs externas (http...) são devolvidas como estão.
 */
export async function urlAssinada(caminho: string | null | undefined, segundos = UMA_HORA) {
  if (!caminho) return null;
  if (/^https?:\/\//.test(caminho) || caminho.startsWith("data:")) return caminho;
  const admin = criarClienteAdmin();
  const { data } = await admin.storage.from(BUCKET).createSignedUrl(caminho, segundos);
  return data?.signedUrl ?? null;
}

export async function urlsAssinadas(caminhos: (string | null | undefined)[], segundos = UMA_HORA) {
  const internos = Array.from(
    new Set(caminhos.filter((c): c is string => !!c && !/^https?:\/\//.test(c) && !c.startsWith("data:"))),
  );
  const mapa = new Map<string, string>();
  if (internos.length) {
    const admin = criarClienteAdmin();
    const { data } = await admin.storage.from(BUCKET).createSignedUrls(internos, segundos);
    data?.forEach((d) => d.path && d.signedUrl && mapa.set(d.path, d.signedUrl));
  }
  return (c: string | null | undefined) => {
    if (!c) return null;
    if (/^https?:\/\//.test(c) || c.startsWith("data:")) return c;
    return mapa.get(c) ?? null;
  };
}

export async function enviarArquivo(caminho: string, conteudo: ArrayBuffer | Buffer | Blob, contentType: string) {
  const admin = criarClienteAdmin();
  const { error } = await admin.storage.from(BUCKET).upload(caminho, conteudo, { contentType, upsert: true });
  if (error) throw new Error(`Falha ao salvar arquivo: ${error.message}`);
  return caminho;
}

export async function baixarArquivo(caminho: string): Promise<{ bytes: Buffer; tipo: string }> {
  if (/^https?:\/\//.test(caminho)) {
    const r = await fetch(caminho);
    if (!r.ok) throw new Error(`Não foi possível baixar ${caminho}`);
    return { bytes: Buffer.from(await r.arrayBuffer()), tipo: r.headers.get("content-type") ?? "application/octet-stream" };
  }
  const admin = criarClienteAdmin();
  const { data, error } = await admin.storage.from(BUCKET).download(caminho);
  if (error || !data) throw new Error(`Arquivo não encontrado: ${caminho}`);
  return { bytes: Buffer.from(await data.arrayBuffer()), tipo: data.type || "application/octet-stream" };
}

export function extensaoDoTipo(tipo: string) {
  if (tipo.includes("png")) return "png";
  if (tipo.includes("webp")) return "webp";
  if (tipo.includes("jpeg") || tipo.includes("jpg")) return "jpg";
  if (tipo.includes("mp4")) return "mp4";
  return "bin";
}
