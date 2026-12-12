import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { exigirUsuario } from "@/lib/supabase/server";
import { DetalheVideo } from "@/components/video/detalhe-video";
import { urlsAssinadas } from "@/lib/storage";
import { env } from "@/lib/env";
import type { CenaVideo, ProjetoVideo } from "@/types";

export const metadata = { title: "Vídeo" };
export const dynamic = "force-dynamic";

export default async function Video({ params }: { params: { id: string } }) {
  const { supabase, user, perfil } = await exigirUsuario();
  const { data } = await supabase
    .from("projetos_video")
    .select("*, cenas:cenas_video(*), produto:produtos(nome), personagem:personagens(nome)")
    .eq("id", params.id)
    .single();
  if (!data) notFound();

  const { cenas, produto, personagem, ...projeto } = data as ProjetoVideo & {
    cenas: CenaVideo[];
    produto: { nome: string } | null;
    personagem: { nome: string } | null;
  };
  const ordenadas = cenas.sort((a, b) => a.ordem - b.ordem);
  const assinar = await urlsAssinadas(ordenadas.map((c) => (c.status === "pronta" ? c.video_url : null)));
  const { data: fav } = await supabase.from("videos_favoritos").select("projeto_id").eq("user_id", user.id).eq("projeto_id", params.id).maybeSingle();

  return (
    <>
      <Link href="/videos" className="inline-flex items-center gap-1 text-label text-texto-sec">
        <ArrowLeft className="h-4 w-4" /> Meus vídeos
      </Link>
      <DetalheVideo
        projeto={projeto as ProjetoVideo}
        cenas={ordenadas.map((c) => ({ ...c, url: c.status === "pronta" ? assinar(c.video_url) : null }))}
        produtoNome={produto?.nome ?? "Produto"}
        personagemNome={personagem?.nome ?? "Personagem"}
        favorito={!!fav}
        saldo={perfil.creditos}
        creditosPorCena={env.creditosPorCena}
      />
    </>
  );
}
