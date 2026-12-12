"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { CATEGORIAS } from "@/lib/produtos";

export const FAIXAS_PRECO = { ate50: "Até R$ 50", "50a100": "R$ 50–100", acima100: "Acima de R$ 100" } as const;
export const COMISSOES = { "5": "Comissão R$ 5+", "10": "Comissão R$ 10+", "20": "Comissão R$ 20+" } as const;
export const TENDENCIAS = { subindo: "Subindo", estavel: "Estável", caindo: "Caindo" } as const;
export const ORDENS = { vendidos: "Mais vendidos", comissao: "Maior comissão", preco_asc: "Menor preço", nota: "Melhor nota", recentes: "Recentes" } as const;

function Chip({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativo}
      className={cn(
        "h-9 px-3.5 rounded-full text-label whitespace-nowrap border transition shrink-0",
        ativo ? "bg-primaria text-white border-primaria" : "bg-superficie text-texto border-borda",
      )}
    >
      {children}
    </button>
  );
}

/** Req. 10: filtros e ordenação por categoria, preço, comissão, vendidos e tendência. */
export function FiltrosProdutos() {
  const router = useRouter();
  const sp = useSearchParams();
  const [busca, setBusca] = useState(sp.get("q") ?? "");

  function definir(chave: string, valor: string | null) {
    const p = new URLSearchParams(sp.toString());
    if (valor === null || p.get(chave) === valor) p.delete(chave);
    else p.set(chave, valor);
    router.replace(`/produtos?${p.toString()}`, { scroll: false });
  }

  useEffect(() => {
    const t = setTimeout(() => {
      if ((sp.get("q") ?? "") !== busca) definir("q", busca || null);
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busca]);

  const grupo = (chave: string, opcoes: Record<string, string>) =>
    Object.entries(opcoes).map(([v, r]) => (
      <Chip key={v} ativo={sp.get(chave) === v} onClick={() => definir(chave, v)}>
        {r}
      </Chip>
    ));

  return (
    <div className="space-y-3">
      <label className="relative block">
        <span className="sr-only">Buscar produto</span>
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-texto-sec" />
        <input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar produto"
          className="w-full h-12 rounded-card border border-borda bg-superficie pl-12 pr-4 outline-none focus:border-primaria focus:ring-2 focus:ring-primaria/20"
        />
      </label>
      <div className="scroll-x -mx-4 px-4">
        <Chip ativo={sp.get("escopo") === "meus"} onClick={() => definir("escopo", "meus")}>
          Meus produtos
        </Chip>
        {grupo("tendencia", TENDENCIAS)}
      </div>
      <div className="scroll-x -mx-4 px-4">{grupo("categoria", Object.fromEntries(CATEGORIAS.map((c) => [c, c])))}</div>
      <div className="scroll-x -mx-4 px-4">
        {grupo("preco", FAIXAS_PRECO)}
        {grupo("comissao", COMISSOES)}
      </div>
      <div className="flex items-center gap-2">
        <label htmlFor="ordem" className="text-label text-texto-sec">
          Ordenar por
        </label>
        <select
          id="ordem"
          value={sp.get("ordem") ?? "vendidos"}
          onChange={(e) => definir("ordem", e.target.value === "vendidos" ? null : e.target.value)}
          className="h-9 rounded-xl border border-borda bg-superficie px-3 text-label"
        >
          {Object.entries(ORDENS).map(([v, r]) => (
            <option key={v} value={v}>
              {r}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
