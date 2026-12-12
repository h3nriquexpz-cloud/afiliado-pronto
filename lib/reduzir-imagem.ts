"use client";

/**
 * Reduz a imagem no navegador antes do envio (lado maior até `maxLado`, JPEG).
 * Fotos de celular passam fácil de 4 MB, acima do limite de upload de hospedagens serverless.
 * Se não conseguir processar, devolve o arquivo original.
 */
export async function reduzirImagem(arquivo: File, maxLado = 2000, qualidade = 0.85): Promise<File> {
  if (!arquivo.type.startsWith("image/") || arquivo.type === "image/gif") return arquivo;
  try {
    const bitmap = await createImageBitmap(arquivo);
    const escala = Math.min(1, maxLado / Math.max(bitmap.width, bitmap.height));
    if (escala === 1 && arquivo.size < 1.5 * 1024 * 1024) {
      bitmap.close();
      return arquivo;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * escala);
    canvas.height = Math.round(bitmap.height * escala);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", qualidade));
    if (!blob) return arquivo;
    return new File([blob], arquivo.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return arquivo;
  }
}
