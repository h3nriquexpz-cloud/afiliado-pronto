import Link from "next/link";
import { Heart, Repeat } from "lucide-react";
import { exigirUsuario } from "@/lib/supabase/server";
import { CabecalhoPagina, Vazio } from "@/components/ui/card";
import { ProdutoCard } from "@/components/produto/produto-card";
import { VideoItem } from "@/components/video/video-item";
import { comFotos, listarVideos } from "@/lib/consultas";
import { cn } from "@/lib/cn";
import type { Produto } from "@/types";

export const metadata = { title: "Favoritos" };

export default async function Favoritos({ searchParams }: { searchParams: { aba?: string } }) {
  const aba = searchParams.aba === "videos" ? "videos" : "produtos";
  const { supabase, user } = await exigirUsuario();

  let conteudo: React.ReactNode;
  if (aba === "produtos") {
    const { data } = await supabase.from("produtos_favoritos").select("produto:produtos(*)").eq("user_id", user.id).order("criado_em", { ascending: false });
    const produtos = await comFotos(((data ?? []).map((f) => f.produto).filter(Boolean) as unknown) as Produto[]);
    conteudo = produtos.length ? (
      produtos.map((p) => <ProdutoCard key={p.id} produto={p} favorito />)
    ) : (
      <Vazio icone={<Heart className="h-6 w-6" />} titulo="Nenhum produto favorito" texto="Toque no coração dos produtos para receber alertas quando subirem em vendas ou a promoção estiver acabando." />
    );
  } else {
    const { data } = await supabase.from("videos_favoritos").select("projeto_id").eq("user_id", user.id);
    const videos = await listarVideos(supabase, { ids: (data ?? []).map((f) => f.projeto_id) });
    conteudo = videos.length ? (
      videos.map((v) => (
        <div key={v.id} className="space-y-2">
          <VideoItem video={v} favorito />
          {v.roteiro && (
            <Link href={`/videos/novo?reusar=${v.id}`} className="flex items-center justify-center gap-2 h-11 rounded-xl border border-borda bg-superficie text-label text-primaria">
              <Repeat className="h-4 w-4" /> Reusar roteiro com outro produto
            </Link>
          )}
        </div>
      ))
    ) : (
      <Vazio icone={<Heart className="h-6 w-6" />} titulo="Nenhum vídeo favorito" texto="Favorite os vídeos que deram certo para reaproveitar o roteiro." />
    );
  }

  const tab = (id: string, rotulo: string) => (
    <Link
      href={`/favoritos?aba=${id}`}
      role="tab"
      aria-selected={aba === id}
      className={cn("flex-1 h-11 grid place-items-center rounded-xl text-label font-semibold", aba === id ? "bg-superficie shadow-suave text-primaria" : "text-texto-sec")}
    >
      {rotulo}
    </Link>
  );

  return (
    <>
      <CabecalhoPagina titulo="Favoritos" />
      <div role="tablist" className="flex gap-1 p-1 rounded-card bg-borda/60">
        {tab("produtos", "Produtos")}
        {tab("videos", "Vídeos")}
      </div>
      <div className="space-y-3">{conteudo}</div>
    </>
  );
}
