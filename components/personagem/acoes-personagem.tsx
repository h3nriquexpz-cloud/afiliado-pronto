"use client";
import { useTransition } from "react";
import Link from "next/link";
import { Archive, ArchiveRestore, Pencil, Star } from "lucide-react";
import { alternarArquivado, definirPadrao } from "@/app/actions/personagens";

export function AcoesPersonagem({ id, padrao, ativo }: { id: string; padrao: boolean; ativo: boolean }) {
  const [pendente, iniciar] = useTransition();
  const btn = "flex-1 h-10 inline-flex items-center justify-center gap-1 rounded-xl text-label border border-borda bg-superficie disabled:opacity-50";
  return (
    <div className="flex gap-1.5">
      <Link href={`/personagens/${id}`} className={btn} aria-label="Editar">
        <Pencil className="h-4 w-4" />
      </Link>
      {ativo && !padrao && (
        <button className={btn} disabled={pendente} onClick={() => iniciar(async () => void (await definirPadrao(id)))} aria-label="Tornar padrão">
          <Star className="h-4 w-4" />
        </button>
      )}
      <button className={btn} disabled={pendente} onClick={() => iniciar(async () => void (await alternarArquivado(id, !ativo)))} aria-label={ativo ? "Arquivar" : "Reativar"}>
        {ativo ? <Archive className="h-4 w-4" /> : <ArchiveRestore className="h-4 w-4" />}
      </button>
    </div>
  );
}
