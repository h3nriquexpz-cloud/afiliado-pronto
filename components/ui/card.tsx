import { cn } from "@/lib/cn";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("bg-superficie border border-borda rounded-card shadow-suave", className)} {...props} />;
}

export function Secao({ titulo, acao, children, className }: { titulo: string; acao?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between">
        <h2 className="text-h2">{titulo}</h2>
        {acao}
      </div>
      {children}
    </section>
  );
}

export function CabecalhoPagina({ titulo, subtitulo, voltar, acao }: { titulo: string; subtitulo?: string; voltar?: React.ReactNode; acao?: React.ReactNode }) {
  return (
    <header className="space-y-1">
      {voltar}
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-h1">{titulo}</h1>
        {acao}
      </div>
      {subtitulo && <p className="text-texto-sec">{subtitulo}</p>}
    </header>
  );
}

export function Vazio({ icone, titulo, texto, acao }: { icone?: React.ReactNode; titulo: string; texto?: string; acao?: React.ReactNode }) {
  return (
    <Card className="flex flex-col items-center text-center gap-3 px-6 py-10">
      {icone && <div className="h-12 w-12 rounded-full bg-primaria-suave text-primaria grid place-items-center">{icone}</div>}
      <p className="font-semibold">{titulo}</p>
      {texto && <p className="text-texto-sec text-sm max-w-xs">{texto}</p>}
      {acao}
    </Card>
  );
}
