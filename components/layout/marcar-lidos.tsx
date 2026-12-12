"use client";
import { useEffect } from "react";
import { marcarAlertasLidos } from "@/app/actions/perfil";

/** Marca os alertas como lidos alguns segundos após abrir a tela. */
export function MarcarLidos({ ids }: { ids: string[] }) {
  useEffect(() => {
    if (!ids.length) return;
    const t = setTimeout(() => void marcarAlertasLidos(ids), 1500);
    return () => clearTimeout(t);
  }, [ids]);
  return null;
}
