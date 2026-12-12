"use client";
import { useState, useTransition } from "react";
import { alternarSugestaoSemanal } from "@/app/actions/perfil";
import { cn } from "@/lib/cn";

export function ToggleSugestao({ inicial }: { inicial: boolean }) {
  const [ativo, setAtivo] = useState(inicial);
  const [pendente, iniciar] = useTransition();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ativo}
      disabled={pendente}
      onClick={() => {
        const novo = !ativo;
        setAtivo(novo);
        iniciar(async () => {
          const r = await alternarSugestaoSemanal(novo);
          if (!r.ok) setAtivo(!novo);
        });
      }}
      className={cn("relative h-7 w-12 rounded-full transition shrink-0", ativo ? "bg-primaria" : "bg-borda")}
    >
      <span className={cn("absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all", ativo ? "left-6" : "left-1")} />
      <span className="sr-only">Sugestão semanal</span>
    </button>
  );
}
