import { exigirUsuario } from "@/lib/supabase/server";
import { CabecalhoPagina } from "@/components/ui/card";
import { WizardNovoVideo } from "@/components/video/wizard-novo-video";
import { comFotos, favoritosProdutos } from "@/lib/consultas";
import { urlsAssinadas } from "@/lib/storage";
import type { Personagem, Produto } from "@/types";

export const metadata = { title: "Novo vídeo" };

export default async function NovoVideo({ searchParams }: { searchParams: { produto?: string; reusar?: string } }) {
  const { supabase, user } = await exigirUsuario();
  const [{ data: personagens }, { data: produtos }, favs] = await Promise.all([
    supabase.from("personagens").select("*").eq("ativo", true).order("padrao", { ascending: false }).order("criado_em", { ascending: false }),
    supabase
      .from("produtos")
      .select("*")
      .eq("status", "ativo")
      .or(`publico.eq.true,criado_por.eq.${user.id}`)
      .order("vendidos", { ascending: false, nullsFirst: false })
      .limit(100),
    favoritosProdutos(supabase, user.id),
  ]);

  let reusar: { id: string; titulo: string } | null = null;
  if (searchParams.reusar) {
    const { data } = await supabase.from("projetos_video").select("id, titulo, roteiro").eq("id", searchParams.reusar).single();
    if (data?.roteiro) reusar = { id: data.id, titulo: data.titulo ?? "vídeo" };
  }

  // garante que o produto vindo do link esteja na lista
  let lista = (produtos ?? []) as Produto[];
  if (searchParams.produto && !lista.some((p) => p.id === searchParams.produto)) {
    const { data } = await supabase.from("produtos").select("*").eq("id", searchParams.produto).single();
    if (data) lista = [data as Produto, ...lista];
  }

  const ps = (personagens ?? []) as Personagem[];
  const assinar = await urlsAssinadas(ps.map((p) => p.imagem_base_url));
  const prods = (await comFotos(lista)).map((p) => ({ ...p, favorito: favs.has(p.id) }));

  return (
    <>
      <CabecalhoPagina titulo="Novo vídeo" />
      <WizardNovoVideo
        personagens={ps.map((p) => ({ ...p, url: assinar(p.imagem_base_url) }))}
        produtos={prods}
        produtoInicial={searchParams.produto}
        reusar={reusar}
      />
    </>
  );
}
