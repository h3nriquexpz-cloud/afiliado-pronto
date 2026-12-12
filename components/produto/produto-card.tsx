import Link from "next/link";
import { Star, AlertTriangle, Clapperboard } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Etiqueta, SetaTendencia } from "@/components/ui/etiquetas";
import { moeda, numero } from "@/lib/format";
import { calcularRisco } from "@/lib/produtos";
import { BotaoFavorito } from "./botao-favorito";
import { FotoProduto } from "./foto-produto";
import type { Produto } from "@/types";

export function RiscoEtiqueta({ produto }: { produto: Pick<Produto, "nota" | "avaliacoes" | "promo_fim"> }) {
  const risco = calcularRisco(produto);
  if (!risco) return null;
  return (
    <Etiqueta cor={risco.nivel === "vermelho" ? "erro" : "alerta"} className="whitespace-normal">
      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
      {risco.motivos.join(" · ")}
    </Etiqueta>
  );
}

/** Req. 9: foto, nome, preço, comissão estimada, vendidos, nota, avaliações, tendência, categoria e risco. */
export function ProdutoCard({ produto, favorito, compacto }: { produto: Produto & { fotoAssinada?: string | null }; favorito: boolean; compacto?: boolean }) {
  return (
    <Card className="p-3 space-y-3">
      <div className="flex gap-3">
        <FotoProduto url={produto.fotoAssinada ?? null} nome={produto.nome} className={compacto ? "h-20 w-20" : "h-24 w-24"} />
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-start gap-2">
            <h3 className="font-semibold leading-snug line-clamp-2 flex-1">{produto.nome}</h3>
            <BotaoFavorito id={produto.id} inicial={favorito} className="-mt-1 -mr-1" />
          </div>
          <div className="flex items-center gap-2 flex-wrap text-sm text-texto-sec">
            {produto.categoria && <span>{produto.categoria}</span>}
            {!produto.publico && <Etiqueta cor="primaria">Meu produto</Etiqueta>}
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-bold text-acao-escura">{moeda(produto.preco_centavos)}</span>
            <SetaTendencia tendencia={produto.tendencia} comTexto />
          </div>
        </div>
      </div>

      <dl className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-primaria-suave py-2">
          <dt className="text-[11px] text-texto-sec">Comissão</dt>
          <dd className="font-semibold text-primaria">{moeda(produto.comissao_estimada_centavos)}</dd>
        </div>
        <div className="rounded-xl bg-fundo py-2">
          <dt className="text-[11px] text-texto-sec">Vendidos</dt>
          <dd className="font-semibold">{numero(produto.vendidos)}</dd>
        </div>
        <div className="rounded-xl bg-fundo py-2">
          <dt className="text-[11px] text-texto-sec">Nota</dt>
          <dd className="font-semibold inline-flex items-center gap-1">
            <Star className="h-3.5 w-3.5 fill-alerta text-alerta" />
            {produto.nota?.toLocaleString("pt-BR") ?? "—"}
            <span className="text-[11px] font-normal text-texto-sec">({numero(produto.avaliacoes)})</span>
          </dd>
        </div>
      </dl>

      <RiscoEtiqueta produto={produto} />

      {!compacto && (
        <Link
          href={`/videos/novo?produto=${produto.id}`}
          className="flex items-center justify-center gap-2 h-12 rounded-xl bg-acao text-white font-semibold hover:bg-acao-escura"
        >
          <Clapperboard className="h-5 w-5" />
          Criar vídeo com este produto
        </Link>
      )}
    </Card>
  );
}
