import { Clapperboard, Plus } from "lucide-react";
import { exigirUsuario } from "@/lib/supabase/server";
import { CabecalhoPagina, Vazio } from "@/components/ui/card";
import { BotaoLink } from "@/components/ui/botao";
import { VideoItem } from "@/components/video/video-item";
import { favoritosVideos, listarVideos } from "@/lib/consultas";

export const metadata = { title: "Meus vídeos" };
export const dynamic = "force-dynamic";

export default async function Videos() {
  const { supabase, user } = await exigirUsuario();
  const [videos, favs] = await Promise.all([listarVideos(supabase), favoritosVideos(supabase, user.id)]);
  return (
    <>
      <CabecalhoPagina titulo="Meus vídeos" subtitulo={`${videos.length} vídeo(s)`} />
      <div className="space-y-3">
        {videos.map((v) => (
          <VideoItem key={v.id} video={v} favorito={favs.has(v.id)} />
        ))}
        {!videos.length && (
          <Vazio
            icone={<Clapperboard className="h-6 w-6" />}
            titulo="Nenhum vídeo ainda"
            texto="Crie o primeiro: escolha o personagem, o produto e revise o roteiro."
            acao={<BotaoLink href="/videos/novo" variante="acao"><Plus className="h-5 w-5" /> Criar vídeo</BotaoLink>}
          />
        )}
      </div>
    </>
  );
}
