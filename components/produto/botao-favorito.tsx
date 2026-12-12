"use client";
import { useState, useTransition } from "react";
import { Heart } from "lucide-react";
import { alternarFavoritoProduto } from "@/app/actions/produtos";
import { alternarFavoritoVideo } from "@/app/actions/videos";
import { cn } from "@/lib/cn";

export function BotaoFavorito({ id, inicial, tipo = "produto", className }: { id: string; inicial: boolean; tipo?: "produto" | "video"; className?: string }) {
  const [fav, setFav] = useState(inicial);
  const [pendente, iniciar] = useTransition();
  return (
    <button
      type="button"
      aria-pressed={fav}
      aria-label={fav ? "Remover dos favoritos" : "Adicionar aos favoritos"}
      disabled={pendente}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const novo = !fav;
        setFav(novo);
        iniciar(async () => {
          const r = tipo === "produto" ? await alternarFavoritoProduto(id, novo) : await alternarFavoritoVideo(id, novo);
          if (!r.ok) setFav(!novo);
        });
      }}
      className={cn("h-10 w-10 grid place-items-center rounded-full bg-superficie/90 border border-borda", className)}
    >
      <Heart className={cn("h-5 w-5 transition", fav ? "fill-erro text-erro" : "text-texto-sec")} />
    </button>
  );
}
