import { CheckCircle2, Loader2, AlertCircle, Clock, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "@/lib/cn";
import type { StatusCena, StatusProjeto, Tendencia } from "@/types";

type Cor = "primaria" | "acao" | "alerta" | "erro" | "sucesso" | "neutra";
const cores: Record<Cor, string> = {
  primaria: "bg-primaria-suave text-primaria",
  acao: "bg-acao-suave text-acao-escura",
  alerta: "bg-alerta-suave text-[#B45309]",
  erro: "bg-erro-suave text-erro",
  sucesso: "bg-sucesso-suave text-sucesso",
  neutra: "bg-fundo text-texto-sec border border-borda",
};

export function Etiqueta({ cor = "neutra", className, children }: { cor?: Cor; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-label whitespace-nowrap", cores[cor], className)}>
      {children}
    </span>
  );
}

const statusInfo: Record<StatusCena | StatusProjeto, { rotulo: string; cor: Cor; icone: React.ReactNode }> = {
  pendente: { rotulo: "Na fila", cor: "neutra", icone: <Clock className="h-3.5 w-3.5" /> },
  rascunho: { rotulo: "Rascunho", cor: "neutra", icone: <Clock className="h-3.5 w-3.5" /> },
  roteiro_pronto: { rotulo: "Roteiro pronto", cor: "primaria", icone: <Clock className="h-3.5 w-3.5" /> },
  gerando: { rotulo: "Gerando", cor: "alerta", icone: <Loader2 className="h-3.5 w-3.5 animate-spin" /> },
  pronta: { rotulo: "Pronta", cor: "sucesso", icone: <CheckCircle2 className="h-3.5 w-3.5" /> },
  pronto: { rotulo: "Pronto", cor: "sucesso", icone: <CheckCircle2 className="h-3.5 w-3.5" /> },
  erro: { rotulo: "Erro", cor: "erro", icone: <AlertCircle className="h-3.5 w-3.5" /> },
};

export function StatusEtiqueta({ status }: { status: StatusCena | StatusProjeto }) {
  const s = statusInfo[status];
  return (
    <Etiqueta cor={s.cor}>
      {s.icone}
      {s.rotulo}
    </Etiqueta>
  );
}

export function SetaTendencia({ tendencia, comTexto }: { tendencia: Tendencia | null; comTexto?: boolean }) {
  if (!tendencia) return null;
  const mapa = {
    subindo: { i: <TrendingUp className="h-4 w-4" />, c: "text-sucesso", t: "Subindo" },
    estavel: { i: <Minus className="h-4 w-4" />, c: "text-texto-sec", t: "Estável" },
    caindo: { i: <TrendingDown className="h-4 w-4" />, c: "text-erro", t: "Caindo" },
  }[tendencia];
  return (
    <span className={cn("inline-flex items-center gap-1 text-label", mapa.c)} title={`Tendência: ${mapa.t}`}>
      {mapa.i}
      {comTexto && mapa.t}
      <span className="sr-only">Tendência {mapa.t}</span>
    </span>
  );
}
