"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Botao } from "./botao";

export function BotaoCopiar({ texto, rotulo = "Copiar" }: { texto: string; rotulo?: string }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <Botao
      type="button"
      variante="secundaria"
      tamanho="sm"
      onClick={async () => {
        await navigator.clipboard.writeText(texto);
        setCopiado(true);
        setTimeout(() => setCopiado(false), 2000);
      }}
    >
      {copiado ? <Check className="h-4 w-4 text-sucesso" /> : <Copy className="h-4 w-4" />}
      {copiado ? "Copiado!" : rotulo}
    </Botao>
  );
}
