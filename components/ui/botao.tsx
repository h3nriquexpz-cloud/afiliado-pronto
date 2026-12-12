import { forwardRef } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

type Variante = "primaria" | "acao" | "secundaria" | "fantasma" | "perigo";
type Tamanho = "md" | "lg" | "sm";

const variantes: Record<Variante, string> = {
  primaria: "bg-primaria text-white hover:bg-primaria-escura",
  acao: "bg-acao text-white hover:bg-acao-escura",
  secundaria: "bg-superficie text-texto border border-borda hover:bg-fundo",
  fantasma: "text-primaria hover:bg-primaria-suave",
  perigo: "bg-superficie text-erro border border-erro/30 hover:bg-erro-suave",
};
const tamanhos: Record<Tamanho, string> = {
  sm: "h-9 px-3 text-label rounded-xl",
  md: "h-12 px-5 text-[15px] font-semibold rounded-xl",
  lg: "h-14 px-6 text-base font-semibold rounded-card",
};

export interface BotaoProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  tamanho?: Tamanho;
  carregando?: boolean;
  bloco?: boolean;
}

export const Botao = forwardRef<HTMLButtonElement, BotaoProps>(function Botao(
  { variante = "primaria", tamanho = "md", carregando, bloco, className, children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || carregando}
      className={cn(
        "inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 disabled:pointer-events-none select-none",
        variantes[variante],
        tamanhos[tamanho],
        bloco && "w-full",
        className,
      )}
      {...props}
    >
      {carregando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
});

export function BotaoLink({
  href,
  variante = "primaria",
  tamanho = "md",
  bloco,
  className,
  children,
}: {
  href: string;
  variante?: Variante;
  tamanho?: Tamanho;
  bloco?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center justify-center gap-2 transition-colors select-none",
        variantes[variante],
        tamanhos[tamanho],
        bloco && "w-full",
        className,
      )}
    >
      {children}
    </Link>
  );
}
