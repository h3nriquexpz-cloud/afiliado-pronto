import { exigirUsuario } from "@/lib/supabase/server";
import { BarraTopo } from "@/components/layout/barra-topo";
import { NavInferior } from "@/components/layout/nav-inferior";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user, perfil } = await exigirUsuario();
  const { count } = await supabase.from("alertas").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("lido", false);

  return (
    <div className="min-h-dvh">
      <BarraTopo userId={user.id} creditos={perfil.creditos} naoLidos={count ?? 0} />
      <main className="mx-auto max-w-screen-sm px-4 pt-5 pb-nav space-y-6">{children}</main>
      <NavInferior />
    </div>
  );
}
