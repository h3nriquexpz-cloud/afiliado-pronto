import { NextResponse } from "next/server";
import { usuarioDaRequisicao } from "@/lib/supabase/server";
import { lerPrintDeProduto } from "@/lib/ai/ler-produto";
import { enviarArquivo, extensaoDoTipo } from "@/lib/storage";
import { erro, tratarErro } from "@/lib/api";

export const maxDuration = 60; // limite seguro em qualquer plano da Vercel

/** Req. 14: a IA lê o print e devolve os campos para o usuário conferir (nada é salvo como produto ainda). */
export async function POST(req: Request) {
  const ctx = await usuarioDaRequisicao();
  if (!ctx) return erro("Faça login para continuar.", 401);
  const form = await req.formData().catch(() => null);
  const arquivo = form?.get("imagem") as File | null;
  const link = (form?.get("link") as string | null)?.trim() || null;
  if (!arquivo || arquivo.size === 0) return erro("Envie o print da página do produto.");
  if (!/^image\/(png|jpe?g|webp)$/.test(arquivo.type)) return erro("Use uma imagem JPG, PNG ou WEBP.");
  if (arquivo.size > 8 * 1024 * 1024) return erro("Imagem muito grande (máx. 8 MB).");

  const { supabase, user } = ctx;
  try {
    const bytes = Buffer.from(await arquivo.arrayBuffer());
    const caminho = await enviarArquivo(`${user.id}/prints/${Date.now()}.${extensaoDoTipo(arquivo.type)}`, bytes, arquivo.type);

    const { data: imp, error } = await supabase
      .from("importacoes_produto")
      .insert({ user_id: user.id, imagem_url: caminho, link_url: link })
      .select("id")
      .single();
    if (error || !imp) throw new Error("Não foi possível registrar a importação.");

    try {
      const dados = await lerPrintDeProduto({ base64: bytes.toString("base64"), tipo: arquivo.type }, link);
      await supabase.from("importacoes_produto").update({ dados_extraidos: dados, status: "extraido" }).eq("id", imp.id);
      return NextResponse.json({ importacaoId: imp.id, dados });
    } catch (e) {
      await supabase.from("importacoes_produto").update({ status: "erro" }).eq("id", imp.id);
      throw e;
    }
  } catch (e) {
    return tratarErro(e);
  }
}
