import Link from "next/link";
import { Bell, ChevronRight, Coins, Heart, LogOut, Shield, UserRound } from "lucide-react";
import { exigirUsuario } from "@/lib/supabase/server";
import { CabecalhoPagina, Card } from "@/components/ui/card";
import { ToggleSugestao } from "@/components/layout/toggle-sugestao";
import { sair } from "@/app/actions/perfil";

export const metadata = { title: "Perfil" };

export default async function Perfil() {
  const { perfil } = await exigirUsuario();
  const links = [
    { href: "/personagens", rotulo: "Meus personagens", icone: UserRound },
    { href: "/favoritos", rotulo: "Favoritos", icone: Heart },
    { href: "/alertas", rotulo: "Alertas", icone: Bell },
    { href: "/creditos", rotulo: "Créditos e plano", icone: Coins },
    ...(perfil.papel === "admin" ? [{ href: "/admin/usuarios", rotulo: "Painel admin", icone: Shield }] : []),
  ];
  return (
    <>
      <CabecalhoPagina titulo="Perfil" />
      <Card className="p-4 flex items-center gap-3">
        <span className="h-12 w-12 rounded-full bg-primaria-suave text-primaria grid place-items-center font-bold text-lg">
          {(perfil.nome ?? perfil.email ?? "?").slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="font-semibold truncate">{perfil.nome}</p>
          <p className="text-sm text-texto-sec truncate">{perfil.email}</p>
        </div>
      </Card>

      <Card className="divide-y divide-borda">
        {links.map(({ href, rotulo, icone: Icone }) => (
          <Link key={href} href={href} className="flex items-center gap-3 p-4">
            <Icone className="h-5 w-5 text-primaria" />
            <span className="flex-1 font-medium">{rotulo}</span>
            <ChevronRight className="h-5 w-5 text-texto-sec" />
          </Link>
        ))}
      </Card>

      <Card className="p-4 flex items-center gap-3">
        <div className="flex-1">
          <p className="font-medium">3 produtos do momento para você</p>
          <p className="text-sm text-texto-sec">Receba toda semana uma sugestão nos alertas.</p>
        </div>
        <ToggleSugestao inicial={perfil.sugestao_semanal} />
      </Card>

      <form action={sair}>
        <button className="w-full h-12 rounded-xl border border-borda bg-superficie text-erro font-semibold inline-flex items-center justify-center gap-2">
          <LogOut className="h-5 w-5" /> Sair
        </button>
      </form>
    </>
  );
}
