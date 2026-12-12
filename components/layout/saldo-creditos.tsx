"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Coins } from "lucide-react";
import { criarClienteBrowser } from "@/lib/supabase/client";
import { cn } from "@/lib/cn";

/** Req. 3: saldo sempre visível no topo, atualizado em tempo real. */
export function SaldoCreditos({ userId, inicial, limiteBaixo = 20 }: { userId: string; inicial: number; limiteBaixo?: number }) {
  const [saldo, setSaldo] = useState(inicial);

  useEffect(() => setSaldo(inicial), [inicial]);

  useEffect(() => {
    const supabase = criarClienteBrowser();
    const canal = supabase
      .channel(`saldo-${userId}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "profiles", filter: `id=eq.${userId}` }, (payload) => {
        const novo = (payload.new as { creditos?: number }).creditos;
        if (typeof novo === "number") setSaldo(novo);
      })
      .subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
  }, [userId]);

  return (
    <Link
      href="/creditos"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 h-9 text-label font-semibold border",
        saldo < limiteBaixo ? "bg-erro-suave text-erro border-erro/20" : "bg-acao-suave text-acao-escura border-acao/20",
      )}
      aria-label={`Saldo: ${saldo} créditos. Abrir créditos e planos`}
    >
      <Coins className="h-4 w-4" aria-hidden />
      {saldo.toLocaleString("pt-BR")}
      <span className="font-medium">créditos</span>
    </Link>
  );
}
