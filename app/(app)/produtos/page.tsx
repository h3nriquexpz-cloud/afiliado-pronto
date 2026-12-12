import { Suspense } from "react";
import Link from "next/link";
import { Camera, PackagePlus, SearchX } from "lucide-react";
import { exigirUsuario } from "@/lib/supabase/server";
import { CabecalhoPagina, Vazio } from "@/components/ui/card";
import { ProdutoCard } from "@/components/produto/produto-card";
import { FiltrosProdutos } from "@/components/produto/filtros";
import { comFotos, favoritosProdutos } from "@/lib/consultas";
import type { Produto } from "@/types";

export const metadata = { title: "Produtos" };

type SP = Record<string, string | undefined>;

export default async function Produtos({ searchParams }: { searchParams: SP }) {
  const { supabase, user } = await exigirUsuario();

  let q = supabase.from("produtos").select("*").eq("status", "ativo");
  if (searchParams.escopo === "meus") q = q.eq("criado_por", user.id).eq("publico", false);
  else q = q.or(`publico.eq.true,criado_por.eq.${user.id}`);
  if (searchParams.q) q = q.ilike("nome", `%${searchParams.q.replace(/[%_,()]/g, " ")}%`);
  if (searchParams.categoria) q = q.eq("categoria", searchParams.categoria);
  if (searchParams.tendencia) q = q.eq("tendencia", searchParams.tendencia);
  if (searchParams.preco === "ate50") q = q.lte("preco_centavos", 5000);
  if (searchParams.preco === "50a100") q = q.gt("preco_centavos", 5000).lte("preco_centavos", 10000);
  if (searchParams.preco === "acima100") q = q.gt("preco_centavos", 10000);
  if (searchParams.comissao) q = q.gte("comissao_estimada_centavos", Number(searchParams.comissao) * 100);

  switch (searchParams.ordem) {
    case "comissao":
      q = q.order("comissao_estimada_centavos", { ascending: false, nullsFirst: false });
      break;
    case "preco_asc":
      q = q.order("preco_centavos", { ascending: true, nullsFirst: false });
      break;
    case "nota":
      q = q.order("nota", { ascending: false, nullsFirst: false });
      break;
    case "recentes":
      q = q.order("criado_em", { ascending: false });
      break;
    default:
      q = q.order("vendidos", { ascending: false, nullsFirst: false });
  }

  const [{ data }, favs] = await Promise.all([q.limit(60), favoritosProdutos(supabase, user.id)]);
  const produtos = await comFotos((data ?? []) as Produto[]);

  return (
    <>
      <CabecalhoPagina
        titulo="Produtos"
        subtitulo="Escolha um produto para criar o vídeo."
        acao={
          <Link href="/produtos/novo" className="inline-flex items-center gap-1 h-10 px-3 rounded-xl border border-borda bg-superficie text-label">
            <PackagePlus className="h-4 w-4" />
            Cadastrar
          </Link>
        }
      />
      <Suspense>
        <FiltrosProdutos />
      </Suspense>

      <div className="space-y-3">
        {produtos.map((p) => (
          <ProdutoCard key={p.id} produto={p} favorito={favs.has(p.id)} />
        ))}
        {!produtos.length && (
          <Vazio icone={<SearchX className="h-6 w-6" />} titulo="Nenhum produto encontrado" texto="Tente tirar algum filtro ou importe o produto por print." />
        )}
      </div>

      <Link
        href="/produtos/importar"
        className="fixed z-30 right-4 bottom-[104px] inline-flex items-center gap-2 h-14 px-5 rounded-full bg-primaria text-white font-semibold shadow-flutuante"
      >
        <Camera className="h-5 w-5" />
        Importar por print
      </Link>
    </>
  );
}
