import Link from "next/link";
import { BellOff, CheckCircle2, Coins, Flame, Sparkles, Timer } from "lucide-react";
import { exigirUsuario } from "@/lib/supabase/server";
import { CabecalhoPagina, Card, Vazio } from "@/components/ui/card";
import { MarcarLidos } from "@/components/layout/marcar-lidos";
import { dataHora } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { Alerta, TipoAlerta } from "@/types";

export const metadata = { title: "Alertas" };
export const dynamic = "force-dynamic";

const ICONES: Record<TipoAlerta, { icone: React.ReactNode; cor: string; rotulo: string }> = {
  produto_em_alta: { icone: <Flame className="h-5 w-5" />, cor: "bg-sucesso-suave text-sucesso", rotulo: "Produto em alta" },
  promo_acabando: { icone: <Timer className="h-5 w-5" />, cor: "bg-alerta-suave text-[#B45309]", rotulo: "Promoção acabando" },
  video_pronto: { icone: <CheckCircle2 className="h-5 w-5" />, cor: "bg-primaria-suave text-primaria", rotulo: "Vídeo pronto" },
  creditos_baixos: { icone: <Coins className="h-5 w-5" />, cor: "bg-erro-suave text-erro", rotulo: "Créditos baixos" },
  sugestao_semanal: { icone: <Sparkles className="h-5 w-5" />, cor: "bg-acao-suave text-acao-escura", rotulo: "Sugestão da semana" },
};

function destino(a: Alerta) {
  if (a.tipo === "video_pronto" && a.projeto_id) return `/videos/${a.projeto_id}`;
  if (a.tipo === "creditos_baixos") return "/creditos";
  if (a.tipo === "sugestao_semanal") return "/produtos?tendencia=subindo";
  if (a.produto_id) return `/videos/novo?produto=${a.produto_id}`;
  return "/inicio";
}

export default async function Alertas() {
  const { supabase } = await exigirUsuario();
  const { data } = await supabase.from("alertas").select("*").order("criado_em", { ascending: false }).limit(100);
  const alertas = (data ?? []) as Alerta[];

  return (
    <>
      <CabecalhoPagina titulo="Alertas" />
      <MarcarLidos ids={alertas.filter((a) => !a.lido).map((a) => a.id)} />
      <ul className="space-y-2">
        {alertas.map((a) => {
          const i = ICONES[a.tipo];
          return (
            <li key={a.id}>
              <Link href={destino(a)}>
                <Card className={cn("p-3 flex gap-3 items-start", !a.lido && "border-primaria/40 bg-primaria-suave/40")}>
                  <span className={cn("h-10 w-10 rounded-full grid place-items-center shrink-0", i.cor)}>{i.icone}</span>
                  <div className="flex-1 space-y-0.5">
                    <p className="text-label text-texto-sec">{i.rotulo} · {dataHora(a.criado_em)}</p>
                    <p className={cn(!a.lido && "font-semibold")}>{a.mensagem}</p>
                  </div>
                  {!a.lido && <span className="h-2.5 w-2.5 rounded-full bg-acao mt-2" aria-label="Não lido" />}
                </Card>
              </Link>
            </li>
          );
        })}
      </ul>
      {!alertas.length && <Vazio icone={<BellOff className="h-6 w-6" />} titulo="Nenhum alerta" texto="Favorite produtos para saber quando eles subirem em vendas ou a promoção estiver acabando." />}
    </>
  );
}
