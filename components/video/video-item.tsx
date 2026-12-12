import Link from "next/link";
import { Film } from "lucide-react";
import { Card } from "@/components/ui/card";
import { StatusEtiqueta } from "@/components/ui/etiquetas";
import { BotaoFavorito } from "@/components/produto/botao-favorito";
import { data } from "@/lib/format";
import type { VideoLista } from "@/lib/consultas";

export function Miniatura({ video }: { video: Pick<VideoLista, "miniatura" | "primeiraCena" | "titulo"> }) {
  return (
    <div className="h-24 w-[54px] rounded-xl overflow-hidden bg-texto/90 grid place-items-center shrink-0">
      {video.primeiraCena ? (
        <video src={`${video.primeiraCena}#t=0.5`} preload="metadata" muted playsInline className="h-full w-full object-cover" aria-label={`Miniatura de ${video.titulo ?? "vídeo"}`} />
      ) : video.miniatura ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={video.miniatura} alt="" className="h-full w-full object-cover" />
      ) : (
        <Film className="h-6 w-6 text-white/70" aria-hidden />
      )}
    </div>
  );
}

export function VideoItem({ video, favorito }: { video: VideoLista; favorito?: boolean }) {
  const prontas = video.cenas.filter((c) => c.status === "pronta").length;
  return (
    <Link href={`/videos/${video.id}`} className="block">
      <Card className="p-3 flex gap-3 items-center hover:border-primaria/40 transition">
        <Miniatura video={video} />
        <div className="flex-1 min-w-0 space-y-1">
          <p className="font-semibold line-clamp-2">{video.titulo ?? video.produto?.nome ?? "Vídeo"}</p>
          <p className="text-sm text-texto-sec">
            {video.personagem?.nome ?? "—"} · {data(video.criado_em)}
          </p>
          <div className="flex items-center gap-2">
            <StatusEtiqueta status={video.status} />
            {video.cenas.length > 0 && (
              <span className="text-xs text-texto-sec">
                {prontas}/{video.cenas.length} cenas
              </span>
            )}
          </div>
        </div>
        {favorito !== undefined && <BotaoFavorito id={video.id} inicial={favorito} tipo="video" />}
      </Card>
    </Link>
  );
}
