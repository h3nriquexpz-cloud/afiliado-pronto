import { Check, Coins, CreditCard, QrCode } from "lucide-react";
import { exigirUsuario } from "@/lib/supabase/server";
import { CabecalhoPagina, Card, Secao } from "@/components/ui/card";
import { Etiqueta } from "@/components/ui/etiquetas";
import { BotaoComprar } from "@/components/layout/botao-comprar";
import { PACOTES_CREDITOS } from "@/lib/pagamentos/pacotes";
import { env } from "@/lib/env";
import { data, dataHora, moeda } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { MovimentoCredito, Plano } from "@/types";

export const metadata = { title: "Créditos e plano" };
export const dynamic = "force-dynamic";

const NOMES_TIPO: Record<MovimentoCredito["tipo"], string> = {
  compra: "Compra", mensalidade: "Plano", uso: "Uso", estorno: "Estorno", ajuste: "Ajuste",
};

export default async function Creditos({ searchParams }: { searchParams: { pagamento?: string } }) {
  const { supabase, perfil } = await exigirUsuario();
  const [{ data: planos }, { data: extrato }] = await Promise.all([
    supabase.from("planos").select("*").eq("ativo", true).order("preco_centavos"),
    supabase.from("movimentos_creditos").select("*").order("criado_em", { ascending: false }).limit(50),
  ]);
  const planoAtual = (planos as Plano[] | null)?.find((p) => p.id === perfil.plano_id);
  const videosEstimados = Math.floor(perfil.creditos / (env.creditosPorCena * 4));

  const avisos: Record<string, { t: string; c: string }> = {
    sucesso: { t: "Pagamento aprovado! Seus créditos já estão (ou estarão em instantes) no saldo.", c: "bg-sucesso-suave text-sucesso" },
    pendente: { t: "Pagamento em análise. Assim que confirmar, os créditos entram automaticamente.", c: "bg-alerta-suave text-[#92400E]" },
    falhou: { t: "O pagamento não foi concluído. Tente novamente.", c: "bg-erro-suave text-erro" },
  };
  const aviso = searchParams.pagamento ? avisos[searchParams.pagamento] : null;

  return (
    <>
      <CabecalhoPagina titulo="Créditos e plano" />
      {aviso && <p className={cn("rounded-xl p-3 text-sm", aviso.c)}>{aviso.t}</p>}

      <Card className="p-5 bg-primaria text-white border-primaria space-y-1">
        <p className="text-white/80 text-label">Seu saldo</p>
        <p className="text-[40px] leading-none font-bold flex items-center gap-2">
          <Coins className="h-8 w-8" /> {perfil.creditos.toLocaleString("pt-BR")}
        </p>
        <p className="text-white/80 text-sm">
          Dá para cerca de {videosEstimados} vídeo(s) de 4 cenas · {env.creditosPorCena} créditos por cena
        </p>
        <p className="text-white/80 text-sm pt-2">
          Plano {planoAtual?.nome ?? "—"}{perfil.plano_renova_em && ` · renova em ${data(perfil.plano_renova_em)}`}
        </p>
      </Card>

      <Secao titulo="Comprar créditos">
        <p className="text-sm text-texto-sec flex items-center gap-3">
          <span className="inline-flex items-center gap-1"><QrCode className="h-4 w-4" /> Pix</span>
          <span className="inline-flex items-center gap-1"><CreditCard className="h-4 w-4" /> Cartão</span>
          <span>· pagamento seguro pelo Mercado Pago</span>
        </p>
        <div className="grid grid-cols-3 gap-2">
          {PACOTES_CREDITOS.map((p) => (
            <Card key={p.id} className={cn("p-3 text-center space-y-2", p.destaque && "border-acao ring-1 ring-acao")}>
              {p.destaque && <Etiqueta cor="acao">Mais usado</Etiqueta>}
              <p className="text-xl font-bold">{p.creditos}</p>
              <p className="text-xs text-texto-sec">créditos</p>
              <p className="font-semibold text-acao-escura">{moeda(p.preco_centavos)}</p>
              <BotaoComprar corpo={{ tipo: "creditos", pacoteId: p.id }} variante={p.destaque ? "acao" : "secundaria"} tamanho="sm" bloco>
                Comprar
              </BotaoComprar>
            </Card>
          ))}
        </div>
      </Secao>

      <Secao titulo="Planos">
        <div className="space-y-3">
          {(planos as Plano[] | null)?.map((p) => {
            const atual = p.id === perfil.plano_id;
            return (
              <Card key={p.id} className={cn("p-4 flex items-center gap-3", atual && "border-primaria")}>
                <div className="flex-1 space-y-0.5">
                  <p className="font-semibold flex items-center gap-2">
                    {p.nome} {atual && <Etiqueta cor="primaria"><Check className="h-3.5 w-3.5" /> Atual</Etiqueta>}
                  </p>
                  <p className="text-sm text-texto-sec">{p.creditos_mensais} créditos/mês{p.descricao ? ` · ${p.descricao}` : ""}</p>
                </div>
                <div className="text-right space-y-1">
                  <p className="font-bold text-acao-escura">{p.preco_centavos ? `${moeda(p.preco_centavos)}/mês` : "Grátis"}</p>
                  {p.preco_centavos > 0 && (
                    <BotaoComprar corpo={{ tipo: "plano", planoId: p.id }} tamanho="sm" variante={atual ? "secundaria" : "primaria"}>
                      {atual ? "Renovar" : "Assinar"}
                    </BotaoComprar>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </Secao>

      <Secao titulo="Extrato">
        <Card className="divide-y divide-borda">
          {((extrato ?? []) as MovimentoCredito[]).map((m) => (
            <div key={m.id} className="p-3 flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{m.descricao ?? NOMES_TIPO[m.tipo]}</p>
                <p className="text-xs text-texto-sec">{NOMES_TIPO[m.tipo]} · {dataHora(m.criado_em)}</p>
              </div>
              <span className={cn("font-semibold tabular-nums", m.quantidade > 0 ? "text-sucesso" : "text-texto")}>
                {m.quantidade > 0 ? "+" : ""}{m.quantidade}
              </span>
            </div>
          ))}
          {!extrato?.length && <p className="p-4 text-sm text-texto-sec">Nenhuma movimentação ainda.</p>}
        </Card>
      </Secao>
    </>
  );
}
