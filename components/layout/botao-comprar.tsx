"use client";
import { useState } from "react";
import { Botao, type BotaoProps } from "@/components/ui/botao";

export function BotaoComprar({ corpo, children, ...props }: { corpo: Record<string, string> } & BotaoProps) {
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  return (
    <div className="space-y-1">
      <Botao
        {...props}
        carregando={carregando}
        onClick={async () => {
          setErro(null);
          setCarregando(true);
          const r = await fetch("/api/pagamentos/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
          const j = await r.json().catch(() => ({}));
          if (!r.ok || !j.url) {
            setCarregando(false);
            return setErro(j.erro ?? "Não foi possível abrir o pagamento.");
          }
          window.location.href = j.url;
        }}
      >
        {children}
      </Botao>
      {erro && <p className="text-xs text-erro">{erro}</p>}
    </div>
  );
}
