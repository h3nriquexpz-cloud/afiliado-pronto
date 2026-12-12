import Link from "next/link";
import { exigirAdmin } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { LinhaProduto, NovoProdutoAdmin } from "@/components/admin/produtos-admin";
import { cn } from "@/lib/cn";
import type { Produto } from "@/types";

export const dynamic = "force-dynamic";

/** Req. 15/40: curadoria compartilhada com todos os clientes. */
export default async function AdminProdutos({ searchParams }: { searchParams: { filtro?: string } }) {
  const { supabase } = await exigirAdmin();
  let q = supabase.from("produtos").select("*, autor:profiles(nome, email)").order("criado_em", { ascending: false }).limit(300);
  if (searchParams.filtro === "privados") q = q.eq("publico", false);
  else if (searchParams.filtro !== "todos") q = q.eq("publico", true);
  const { data } = await q;
  const lista = (data ?? []) as (Produto & { autor: { nome: string | null; email: string | null } | null })[];

  const filtro = searchParams.filtro ?? "publicos";
  const aba = (id: string, rotulo: string) => (
    <Link href={`/admin/produtos?filtro=${id}`} className={cn("px-3 h-9 inline-flex items-center rounded-full border text-label", filtro === id ? "bg-primaria text-white border-primaria" : "bg-superficie border-borda")}>
      {rotulo}
    </Link>
  );

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {aba("publicos", "Curadoria pública")}
          {aba("privados", "Enviados por usuários")}
          {aba("todos", "Todos")}
        </div>
        <NovoProdutoAdmin />
      </div>
      <p className="text-sm text-texto-sec">
        Produtos entram por curadoria do admin, cadastro manual ou importação por print — não há coleta automática do TikTok Shop.
        Produtos enviados por usuários podem ser revisados e publicados para todos.
      </p>
      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-texto-sec border-b border-borda">
            <tr>
              {["Produto", "Visibilidade", "Preço", "Comissão", "Vendidos", "Nota", "Tendência", "Ações"].map((h) => (
                <th key={h} className="px-4 py-3 font-medium whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-borda">
            {lista.map((p) => (
              <LinhaProduto key={p.id} p={p} autor={p.autor?.nome ?? p.autor?.email ?? "—"} />
            ))}
          </tbody>
        </table>
        {!lista.length && <p className="p-6 text-center text-texto-sec">Nenhum produto.</p>}
      </Card>
    </>
  );
}
