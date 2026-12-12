"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ShoppingBag, Plus, Clapperboard, User } from "lucide-react";
import { cn } from "@/lib/cn";

const itens = [
  { href: "/inicio", rotulo: "Início", icone: Home },
  { href: "/produtos", rotulo: "Produtos", icone: ShoppingBag },
  { href: "/videos/novo", rotulo: "Criar", icone: Plus, central: true },
  { href: "/videos", rotulo: "Vídeos", icone: Clapperboard },
  { href: "/perfil", rotulo: "Perfil", icone: User },
];

const PERFIL = ["/perfil", "/personagens", "/favoritos", "/creditos", "/alertas"];

export function NavInferior() {
  const path = usePathname();
  const ativo = (href: string) => {
    if (href === "/videos") return path === "/videos" || (path.startsWith("/videos/") && !path.startsWith("/videos/novo"));
    if (href === "/perfil") return PERFIL.some((p) => path.startsWith(p));
    return path.startsWith(href);
  };

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-superficie border-t border-borda safe-bottom" aria-label="Navegação principal">
      <ul className="mx-auto max-w-screen-sm grid grid-cols-5 h-[72px]">
        {itens.map(({ href, rotulo, icone: Icone, central }) => (
          <li key={href} className="flex">
            <Link
              href={href}
              className={cn(
                "flex-1 flex flex-col items-center justify-center gap-1 text-[12px] font-medium",
                ativo(href) ? "text-primaria" : "text-texto-sec",
              )}
              aria-current={ativo(href) ? "page" : undefined}
            >
              {central ? (
                <span className="-mt-7 h-14 w-14 rounded-full bg-acao text-white grid place-items-center shadow-flutuante ring-4 ring-superficie">
                  <Icone className="h-7 w-7" strokeWidth={2.5} />
                </span>
              ) : (
                <Icone className="h-6 w-6" />
              )}
              {rotulo}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
