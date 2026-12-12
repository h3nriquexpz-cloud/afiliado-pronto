import JSZip from "jszip";
import { usuarioDaRequisicao } from "@/lib/supabase/server";
import { baixarArquivo } from "@/lib/storage";
import { erro, tratarErro } from "@/lib/api";
import type { CenaVideo, ProjetoVideo } from "@/types";

export const maxDuration = 120;

const LEMBRETE = `LEMBRETES ANTES DE POSTAR
- Marque como conteúdo gerado por IA ao postar.
- Use a foto/vídeo oficial do produto nas cenas de close para o produto aparecer igual ao real.
- Não prometa resultados que o produto não declara.`;

/** Req. 27: pacote completo (cenas, legenda, hashtags, roteiro). */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const ctx = await usuarioDaRequisicao();
  if (!ctx) return erro("Faça login para continuar.", 401);
  const { data } = await ctx.supabase
    .from("projetos_video")
    .select("*, cenas:cenas_video(*)")
    .eq("id", params.id)
    .single();
  if (!data) return erro("Vídeo não encontrado.", 404);
  const projeto = data as ProjetoVideo & { cenas: CenaVideo[] };
  const cenas = projeto.cenas.sort((a, b) => a.ordem - b.ordem);

  try {
    const zip = new JSZip();
    for (const c of cenas) {
      if (c.status === "pronta" && c.video_url) {
        const { bytes } = await baixarArquivo(c.video_url);
        zip.file(`cena-${String(c.ordem).padStart(2, "0")}.mp4`, bytes);
      }
    }
    zip.file("legenda.txt", `${projeto.legenda ?? ""}\n\n${projeto.hashtags ?? ""}\n`);
    zip.file("hashtags.txt", projeto.hashtags ?? "");
    zip.file(
      "roteiro.txt",
      cenas.map((c) => `CENA ${c.ordem} (${c.duracao_seg}s) [${c.bloco ?? ""}]\n${c.fala ?? ""}`).join("\n\n") + `\n\n${LEMBRETE}\n`,
    );
    zip.file("LEIA-ME.txt", LEMBRETE);
    const conteudo = await zip.generateAsync({ type: "uint8array" });
    const nome = (projeto.titulo ?? "video").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").toLowerCase().slice(0, 40) || "video";
    return new Response(Buffer.from(conteudo), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${nome}.zip"`,
      },
    });
  } catch (e) {
    return tratarErro(e);
  }
}
