"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const ABAS = [
  { href: "/admin/usuarios", rotulo: "Usuários e custos" },
  { href: "/admin/produtos", rotulo: "Curadoria de produtos" },
  { href: "/admin/planos", rotulo: "Planos" },
];

export function AbasAdmin() {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto">
      {ABAS.map((a) => (
        <Link
          key={a.href}
          href={a.href}
          className={cn("px-4 h-11 inline-flex items-center border-b-2 text-label whitespace-nowrap", path.startsWith(a.href) ? "border-primaria text-primaria" : "border-transparent text-texto-sec")}
        >
          {a.rotulo}
        </Link>
      ))}
    </nav>
  );
}
