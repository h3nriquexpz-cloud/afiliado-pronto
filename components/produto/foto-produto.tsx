import { Package } from "lucide-react";
import { cn } from "@/lib/cn";

export function FotoProduto({ url, nome, className }: { url: string | null; nome: string; className?: string }) {
  return (
    <div className={cn("bg-fundo border border-borda rounded-xl overflow-hidden grid place-items-center shrink-0", className)}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={nome} className="h-full w-full object-cover" loading="lazy" />
      ) : (
        <Package className="h-8 w-8 text-texto-sec/60" aria-hidden />
      )}
    </div>
  );
}
