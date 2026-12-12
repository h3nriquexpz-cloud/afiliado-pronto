"use client";
import { useEffect } from "react";
import { X } from "lucide-react";

export function Modal({ aberto, aoFechar, titulo, children }: { aberto: boolean; aoFechar: () => void; titulo: string; children: React.ReactNode }) {
  useEffect(() => {
    if (!aberto) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && aoFechar();
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [aberto, aoFechar]);

  if (!aberto) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label={titulo}>
      <button className="absolute inset-0 bg-texto/40" aria-label="Fechar" onClick={aoFechar} />
      <div className="relative w-full sm:max-w-md bg-superficie rounded-t-[24px] sm:rounded-card p-5 pb-8 space-y-4 shadow-flutuante safe-bottom">
        <div className="flex items-center justify-between">
          <h2 className="text-h2">{titulo}</h2>
          <button onClick={aoFechar} className="h-10 w-10 grid place-items-center rounded-full hover:bg-fundo" aria-label="Fechar">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
