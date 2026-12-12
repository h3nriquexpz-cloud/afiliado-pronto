import { criarClienteAdmin } from "@/lib/supabase/server";
import { Card, Secao } from "@/components/ui/card";
import { StatusEtiqueta } from "@/components/ui/etiquetas";
import { AjusteCreditos } from "@/components/admin/ajuste-creditos";
import { env } from "@/lib/env";
import { data, moeda } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { Profile, StatusProjeto } from "@/types";

export const dynamic = "force-dynamic";

function Metrica({ rotulo, valor, destaque }: { rotulo: string; valor: string; destaque?: "bom" | "ruim" }) {
  return (
    <Card className="p-4">
      <p className="text-label text-texto-sec">{rotulo}</p>
      <p className={cn("text-2xl font-bold", destaque === "bom" && "text-sucesso", destaque === "ruim" && "text-erro")}>{valor}</p>
    </Card>
  );
}

/** Req. 39/41: usuários, créditos, custo de geração por vídeo e margem. */
export default async function AdminUsuarios() {
  const admin = criarClienteAdmin(); // acesso já validado no layout (exigirAdmin)
  const [{ data: perfis }, { data: planos }, { data: pagos }, { data: projetos }] = await Promise.all([
    admin.from("profiles").select("*").order("criado_em", { ascending: false }).limit(500),
    admin.from("planos").select("id, nome"),
    admin.from("pagamentos").select("user_id, valor_centavos").eq("status", "pago"),
    admin
      .from("projetos_video")
      .select("id, user_id, titulo, status, custo_creditos, criado_em, cenas:cenas_video(custo_provedor_centavos)")
      .order("criado_em", { ascending: false })
      .limit(1000),
  ]);

  const nomePlano = new Map((planos ?? []).map((p) => [p.id, p.nome]));
  const receitaPorUser = new Map<string, number>();
  (pagos ?? []).forEach((p) => receitaPorUser.set(p.user_id, (receitaPorUser.get(p.user_id) ?? 0) + p.valor_centavos));

  type Proj = { id: string; user_id: string; titulo: string | null; status: StatusProjeto; custo_creditos: number; criado_em: string; cenas: { custo_provedor_centavos: number }[] };
  const lista = (projetos ?? []) as Proj[];
  const custoProvedor = (p: Proj) => p.cenas.reduce((s, c) => s + c.custo_provedor_centavos, 0);
  const receitaVideo = (p: Proj) => p.custo_creditos * env.valorCreditoCentavos;

  const porUser = new Map<string, { videos: number; creditos: number; custo: number }>();
  lista.forEach((p) => {
    const u = porUser.get(p.user_id) ?? { videos: 0, creditos: 0, custo: 0 };
    u.videos++;
    u.creditos += p.custo_creditos;
    u.custo += custoProvedor(p);
    porUser.set(p.user_id, u);
  });

  const receitaTotal = (pagos ?? []).reduce((s, p) => s + p.valor_centavos, 0);
  const custoTotal = lista.reduce((s, p) => s + custoProvedor(p), 0);
  const margem = receitaTotal - custoTotal;
  const comCusto = lista.filter((p) => p.custo_creditos > 0);
  const custoMedio = comCusto.length ? Math.round(comCusto.reduce((s, p) => s + custoProvedor(p), 0) / comCusto.length) : 0;

  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <Metrica rotulo="Usuários" valor={String(perfis?.length ?? 0)} />
        <Metrica rotulo="Receita (pagamentos pagos)" valor={moeda(receitaTotal)} />
        <Metrica rotulo="Custo de geração" valor={moeda(custoTotal)} />
        <Metrica rotulo="Margem" valor={moeda(margem)} destaque={margem >= 0 ? "bom" : "ruim"} />
        <Metrica rotulo="Custo médio por vídeo" valor={moeda(custoMedio)} />
      </div>
      <p className="text-xs text-texto-sec">
        Custo estimado em {moeda(env.custoProvedorCentavosPorSeg)}/segundo de vídeo (CUSTO_PROVEDOR_CENTAVOS_POR_SEG). Receita por vídeo calculada com {moeda(env.valorCreditoCentavos)} por crédito (VALOR_CREDITO_CENTAVOS).
      </p>

      <Secao titulo="Usuários">
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-texto-sec border-b border-borda">
              <tr>
                {["Usuário", "Plano", "Créditos", "Vídeos", "Créditos usados", "Custo geração", "Receita", "Margem", ""].map((h) => (
                  <th key={h} className="px-4 py-3 font-medium whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-borda">
              {((perfis ?? []) as Profile[]).map((u) => {
                const s = porUser.get(u.id) ?? { videos: 0, creditos: 0, custo: 0 };
                const receita = receitaPorUser.get(u.id) ?? 0;
                const m = receita - s.custo;
                return (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium">{u.nome} {u.papel === "admin" && <span className="text-xs text-primaria">(admin)</span>}</p>
                      <p className="text-xs text-texto-sec">{u.email} · desde {data(u.criado_em)}</p>
                    </td>
                    <td className="px-4 py-3">{nomePlano.get(u.plano_id ?? "") ?? "—"}</td>
                    <td className="px-4 py-3 font-semibold tabular-nums">{u.creditos}</td>
                    <td className="px-4 py-3 tabular-nums">{s.videos}</td>
                    <td className="px-4 py-3 tabular-nums">{s.creditos}</td>
                    <td className="px-4 py-3 tabular-nums">{moeda(s.custo)}</td>
                    <td className="px-4 py-3 tabular-nums">{moeda(receita)}</td>
                    <td className={cn("px-4 py-3 tabular-nums font-semibold", m < 0 ? "text-erro" : "text-sucesso")}>{moeda(m)}</td>
                    <td className="px-4 py-3"><AjusteCreditos userId={u.id} nome={u.nome ?? u.email ?? "usuário"} saldo={u.creditos} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      </Secao>

      <Secao titulo="Custo por vídeo (últimos)">
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-texto-sec border-b border-borda">
              <tr>
                {["Vídeo", "Status", "Data", "Créditos", "Receita est.", "Custo geração", "Margem"].map((h) => (
                  <th key={h} className="px-4 py-3 font-medium whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-borda">
              {lista.slice(0, 50).map((p) => {
                const r = receitaVideo(p);
                const c = custoProvedor(p);
                return (
                  <tr key={p.id}>
                    <td className="px-4 py-3">{p.titulo ?? "—"}</td>
                    <td className="px-4 py-3"><StatusEtiqueta status={p.status} /></td>
                    <td className="px-4 py-3">{data(p.criado_em)}</td>
                    <td className="px-4 py-3 tabular-nums">{p.custo_creditos}</td>
                    <td className="px-4 py-3 tabular-nums">{moeda(r)}</td>
                    <td className="px-4 py-3 tabular-nums">{moeda(c)}</td>
                    <td className={cn("px-4 py-3 tabular-nums font-semibold", r - c < 0 ? "text-erro" : "text-sucesso")}>{moeda(r - c)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      </Secao>
    </>
  );
}
