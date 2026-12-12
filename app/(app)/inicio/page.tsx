import Link from "next/link";
import { Plus, UserRound, Clapperboard } from "lucide-react";
import { exigirUsuario } from "@/lib/supabase/server";
import { Secao, Vazio } from "@/components/ui/card";
import { BotaoLink } from "@/components/ui/botao";
import { ProdutoCard } from "@/components/produto/produto-card";
import { VideoItem } from "@/components/video/video-item";
import { comFotos, favoritosProdutos, listarVideos } from "@/lib/consultas";
import type { Produto } from "@/types";

export const metadata = { title: "Início" };

export default async function Inicio() {
  const { supabase, user, perfil } = await exigirUsuario();

  const [{ data: emAlta }, videos, favs, { count: qtdPersonagens }] = await Promise.all([
    supabase
      .from("produtos")
      .select("*")
      .eq("publico", true)
      .eq("status", "ativo")
      .order("tendencia", { ascending: false, nullsFirst: false }) // "subindo" > "estavel" > "caindo"
      .order("vendidos", { ascending: false, nullsFirst: false })
      .limit(3),
    listarVideos(supabase, { limite: 3 }),
    favoritosProdutos(supabase, user.id),
    supabase.from("personagens").select("id", { count: "exact", head: true }).eq("ativo", true),
  ]);
  const produtos = await comFotos((emAlta ?? []) as Produto[]);
  const primeiroNome = (perfil.nome ?? "").split(" ")[0];

  return (
    <>
      <div className="space-y-1">
        <h1 className="text-h1">Olá{primeiroNome ? `, ${primeiroNome}` : ""}!</h1>
        <p className="text-texto-sec">Escolha um produto e o seu personagem faz o vídeo.</p>
      </div>

      <BotaoLink href="/videos/novo" variante="acao" tamanho="lg" bloco className="h-16 text-lg shadow-flutuante">
        <Plus className="h-6 w-6" strokeWidth={2.5} />
        Criar novo vídeo
      </BotaoLink>

      {!qtdPersonagens && (
        <Link href="/personagens/novo" className="flex items-center gap-3 rounded-card border border-dashed border-primaria/40 bg-primaria-suave p-4">
          <UserRound className="h-8 w-8 text-primaria shrink-0" />
          <span>
            <span className="block font-semibold text-primaria">Primeiro passo: crie seu personagem</span>
            <span className="text-sm text-texto-sec">É quem vai aparecer nos vídeos no seu lugar.</span>
          </span>
        </Link>
      )}

      <Secao titulo="Produtos do momento" acao={<Link href="/produtos?ordem=vendidos" className="text-label text-primaria">Ver todos</Link>}>
        <div className="space-y-3">
          {produtos.map((p) => (
            <ProdutoCard key={p.id} produto={p} favorito={favs.has(p.id)} />
          ))}
          {!produtos.length && <Vazio titulo="Nenhum produto na curadoria ainda" texto="Cadastre ou importe um produto por print." />}
        </div>
      </Secao>

      <Secao titulo="Meus últimos vídeos" acao={<Link href="/videos" className="text-label text-primaria">Ver todos</Link>}>
        <div className="space-y-3">
          {videos.map((v) => (
            <VideoItem key={v.id} video={v} />
          ))}
          {!videos.length && (
            <Vazio icone={<Clapperboard className="h-6 w-6" />} titulo="Você ainda não criou vídeos" texto="Leva poucos minutos: personagem, produto e pronto." />
          )}
        </div>
      </Secao>
    </>
  );
}
