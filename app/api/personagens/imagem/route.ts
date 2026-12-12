import { NextResponse } from "next/server";
import { z } from "zod";
import { usuarioDaRequisicao } from "@/lib/supabase/server";
import { gerarImagensPersonagem } from "@/lib/providers/imagem";
import { enviarArquivo, extensaoDoTipo, urlsAssinadas } from "@/lib/storage";
import { debitar, estornar } from "@/lib/creditos";
import { env } from "@/lib/env";
import { erro, tratarErro } from "@/lib/api";

export const maxDuration = 60; // limite seguro em qualquer plano da Vercel

const corpo = z.object({ personagemId: z.string().uuid() });

/** Req. 5: gera novas versões da imagem base até o usuário aprovar. */
export async function POST(req: Request) {
  const ctx = await usuarioDaRequisicao();
  if (!ctx) return erro("Faça login para continuar.", 401);
  const parsed = corpo.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return erro("Salve o personagem antes de gerar a imagem.");
  const { supabase, user } = ctx;

  const { data: p } = await supabase.from("personagens").select("*").eq("id", parsed.data.personagemId).single();
  if (!p) return erro("Personagem não encontrado.", 404);
  const prompt = [p.prompt_imagem, p.cenario && `Cenário: ${p.cenario}`].filter(Boolean).join(". ");
  if (!prompt) return erro("Descreva a aparência do personagem para gerar a imagem.");

  const custo = env.creditosPorImagem;
  try {
    if (custo > 0) await debitar(user.id, custo, `Imagem do personagem ${p.nome}`);
    let imagens;
    try {
      imagens = await gerarImagensPersonagem(prompt, 2);
    } catch (e) {
      if (custo > 0) await estornar(user.id, custo, `Estorno: imagem do personagem ${p.nome} falhou`);
      throw e;
    }
    const caminhos = await Promise.all(
      imagens.map((img, i) =>
        enviarArquivo(`${user.id}/personagens/${p.id}-${Date.now()}-${i}.${img.tipo.includes("svg") ? "svg" : extensaoDoTipo(img.tipo)}`, img.bytes, img.tipo),
      ),
    );
    const versoes = [...(p.imagens_versoes ?? []), ...caminhos];
    await supabase.from("personagens").update({ imagens_versoes: versoes }).eq("id", p.id);
    const assinar = await urlsAssinadas(caminhos);
    return NextResponse.json({ novas: caminhos.map((c) => ({ caminho: c, url: assinar(c) })) });
  } catch (e) {
    return tratarErro(e);
  }
}
