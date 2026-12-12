import { forwardRef } from "react";
import { cn } from "@/lib/cn";

const base =
  "w-full rounded-xl border border-borda bg-superficie px-4 text-corpo text-texto placeholder:text-texto-sec/70 focus:border-primaria focus:ring-2 focus:ring-primaria/20 outline-none transition";

export function Rotulo({ htmlFor, children, dica }: { htmlFor?: string; children: React.ReactNode; dica?: string }) {
  return (
    <label htmlFor={htmlFor} className="block space-y-1">
      <span className="text-label text-texto">{children}</span>
      {dica && <span className="block text-xs text-texto-sec">{dica}</span>}
    </label>
  );
}

export const Entrada = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(function Entrada(
  { className, ...p },
  ref,
) {
  return <input ref={ref} className={cn(base, "h-12", className)} {...p} />;
});

export const AreaTexto = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(function AreaTexto(
  { className, ...p },
  ref,
) {
  return <textarea ref={ref} className={cn(base, "py-3 min-h-[96px] resize-y", className)} {...p} />;
});

export const Selecao = forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(function Selecao(
  { className, ...p },
  ref,
) {
  return <select ref={ref} className={cn(base, "h-12 appearance-none bg-[length:16px] pr-10", className)} {...p} />;
});

export function Campo({ rotulo, dica, children, id }: { rotulo: string; dica?: string; children: React.ReactNode; id?: string }) {
  return (
    <div className="space-y-1.5">
      <Rotulo htmlFor={id} dica={dica}>
        {rotulo}
      </Rotulo>
      {children}
    </div>
  );
}

export function MensagemErro({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return <p role="alert" className="rounded-xl bg-erro-suave text-erro text-sm px-4 py-3">{children}</p>;
}
