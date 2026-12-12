import { ShieldAlert } from "lucide-react";

/** Regra 6 / Req. 26: lembrete em toda tela de download. */
export function AvisoIA() {
  return (
    <div className="rounded-card border-2 border-alerta bg-alerta-suave p-4 space-y-2" role="note">
      <p className="flex items-center gap-2 font-semibold text-[#92400E]">
        <ShieldAlert className="h-5 w-5 shrink-0" />
        Marque como conteúdo gerado por IA ao postar
      </p>
      <ul className="text-sm text-[#92400E] space-y-1 list-disc pl-5">
        <li>Use a foto/vídeo oficial do produto nas cenas de close para o produto aparecer igual ao real.</li>
        <li>Não prometa resultados que o produto não declara.</li>
      </ul>
    </div>
  );
}
