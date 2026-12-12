"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { criarClienteBrowser } from "@/lib/supabase/client";

export function SinoAlertas({ userId, naoLidos }: { userId: string; naoLidos: number }) {
  const [qtd, setQtd] = useState(naoLidos);
  useEffect(() => setQtd(naoLidos), [naoLidos]);

  useEffect(() => {
    const supabase = criarClienteBrowser();
    const canal = supabase
      .channel(`alertas-${userId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "alertas", filter: `user_id=eq.${userId}` }, () =>
        setQtd((q) => q + 1),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
  }, [userId]);

  return (
    <Link href="/alertas" className="relative h-10 w-10 grid place-items-center rounded-full hover:bg-fundo" aria-label={`Alertas${qtd ? `: ${qtd} novos` : ""}`}>
      <Bell className="h-5 w-5 text-texto" />
      {qtd > 0 && (
        <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-acao text-white text-[11px] font-bold grid place-items-center">
          {qtd > 9 ? "9+" : qtd}
        </span>
      )}
    </Link>
  );
}
