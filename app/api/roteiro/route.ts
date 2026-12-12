import { NextResponse } from "next/server";
import { z } from "zod";
import { usuarioDaRequisicao } from "@/lib/supabase/server";
import { gerarRoteiro, DURACAO_CENA } from "@/lib/ai/roteiro";
import { custoEstimado } from "@/lib/creditos";
import { erro, tratarErro } from "@/lib/api";
import type { Personagem, Produto, Roteiro } from "@/types";

export const maxDuration = 60; // limite seguro em qualquer plano da Vercel

const corpo = z.object({
  personagemId: z.string().uuid(),
  produtoId: z.string().uuid(),
  roteiroOrigemId: z.string().uuid().optional(),
});

/** Req. 17/18/24/29: gera o roteiro (cenas de 8s + legenda + hashtags) e cria o projeto. */
export async function POST(req: Request) {
  const ctx = await usuarioDaRequisicao();
  if (!ctx) return erro("Faça login para continuar.", 401);
  const parsed = corpo.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return erro("Escolha um personagem e um produto.");
  const { personagemId, produtoId, roteiroOrigemId } = parsed.data;
  const { supabase, user } = ctx;

  try {
    // RLS garante que só vemos o que o usuário pode usar
    const [{ data: personagem }, { data: produto }] = await Promise.all([
      supabase.from("personagens").select("*").eq("id", personagemId).single(),
      supabase.from("produtos").select("*").eq("id", produtoId).single(),
    ]);
    if (!personagem) return erro("Personagem não encontrado.", 404);
    if (!produto) return erro("Produto não encontrado.", 404);

    let roteiroModelo: Roteiro | null = null;
    if (roteiroOrigemId) {
      const { data: origem } = await supabase.from("projetos_video").select("roteiro").eq("id", roteiroOrigemId).single();
      roteiroModelo = (origem?.roteiro as Roteiro) ?? null;
    }

    const roteiro = await gerarRoteiro({ produto: produto as Produto, personagem: personagem as Personagem, roteiroModelo });

    const { data: projeto, error } = await supabase
      .from("projetos_video")
      .insert({
        user_id: user.id,
        personagem_id: personagemId,
        produto_id: produtoId,
        titulo: (produto as Produto).nome,
        status: "roteiro_pronto",
        roteiro,
        legenda: roteiro.legenda,
        hashtags: roteiro.hashtags.map((h) => `#${h}`).join(" "),
        roteiro_origem_id: roteiroOrigemId ?? null,
      })
      .select("id")
      .single();
    if (error || !projeto) throw new Error("Não foi possível salvar o roteiro.");

    const { error: errCenas } = await supabase.from("cenas_video").insert(
      roteiro.cenas.map((c) => ({
        projeto_id: projeto.id,
        ordem: c.ordem,
        bloco: c.blocos.join(","),
        fala: c.fala,
        prompt_visual: c.prompt_visual,
        duracao_seg: DURACAO_CENA,
      })),
    );
    if (errCenas) throw new Error("Não foi possível salvar as cenas.");

    return NextResponse.json({ id: projeto.id, custo: custoEstimado(roteiro.cenas.length) });
  } catch (e) {
    return tratarErro(e);
  }
}
