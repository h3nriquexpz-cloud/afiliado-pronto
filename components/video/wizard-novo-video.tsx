"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Search, Sparkles, UserRound, Repeat } from "lucide-react";
import { Botao } from "@/components/ui/botao";
import { Card, Vazio } from "@/components/ui/card";
import { MensagemErro } from "@/components/ui/campos";
import { Etiqueta, SetaTendencia } from "@/components/ui/etiquetas";
import { FotoProduto } from "@/components/produto/foto-produto";
import { RiscoEtiqueta } from "@/components/produto/produto-card";
import { BarraPassos } from "./barra-passos";
import { moeda, numero } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { Personagem, Produto } from "@/types";

type P = Personagem & { url: string | null };
type Pr = Produto & { fotoAssinada: string | null; favorito: boolean };

export function WizardNovoVideo({
  personagens,
  produtos,
  produtoInicial,
  reusar,
}: {
  personagens: P[];
  produtos: Pr[];
  produtoInicial?: string;
  reusar?: { id: string; titulo: string } | null;
}) {
  const router = useRouter();
  const padrao = personagens.find((p) => p.padrao) ?? personagens[0];
  const [passo, setPasso] = useState(0);
  const [personagemId, setPersonagemId] = useState<string | undefined>(padrao?.id);
  const [produtoId, setProdutoId] = useState<string | undefined>(produtoInicial);
  const [busca, setBusca] = useState("");
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const filtrados = useMemo(() => {
    const t = busca.trim().toLowerCase();
    const l = t ? produtos.filter((p) => p.nome.toLowerCase().includes(t)) : produtos;
    return [...l].sort((a, b) => Number(b.favorito) - Number(a.favorito) || Number(b.id === produtoInicial) - Number(a.id === produtoInicial));
  }, [busca, produtos, produtoInicial]);

  const personagem = personagens.find((p) => p.id === personagemId);
  const produto = produtos.find((p) => p.id === produtoId);

  async function gerarRoteiro() {
    setErro(null);
    setGerando(true);
    const r = await fetch("/api/roteiro", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ personagemId, produtoId, roteiroOrigemId: reusar?.id }),
    });
    const corpo = await r.json().catch(() => ({}));
    if (!r.ok) {
      setGerando(false);
      return setErro(corpo.erro ?? "Não foi possível gerar o roteiro.");
    }
    router.push(`/videos/${corpo.id}`);
  }

  if (!personagens.length) {
    return (
      <Vazio
        icone={<UserRound className="h-6 w-6" />}
        titulo="Crie seu personagem primeiro"
        texto="Ele é quem vai falar no vídeo. Leva 1 minuto."
        acao={<Link href="/personagens/novo" className="h-12 px-5 inline-flex items-center rounded-xl bg-primaria text-white font-semibold">Criar personagem</Link>}
      />
    );
  }

  return (
    <div className="space-y-5">
      <BarraPassos atual={passo} />
      {reusar && (
        <p className="flex items-center gap-2 rounded-xl bg-primaria-suave text-primaria text-sm p-3">
          <Repeat className="h-4 w-4 shrink-0" /> Reaproveitando o roteiro de “{reusar.titulo}” com outro produto.
        </p>
      )}

      {passo === 0 && (
        <div className="space-y-3">
          <h2 className="text-h2">Quem vai aparecer no vídeo?</h2>
          <div className="grid grid-cols-2 gap-3" role="radiogroup">
            {personagens.map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={p.id === personagemId}
                onClick={() => setPersonagemId(p.id)}
                className={cn("text-left rounded-card border-2 bg-superficie p-2 space-y-2", p.id === personagemId ? "border-primaria" : "border-borda")}
              >
                <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-primaria-suave grid place-items-center">
                  {p.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.url} alt={p.nome} className="h-full w-full object-cover" />
                  ) : (
                    <UserRound className="h-10 w-10 text-primaria/50" />
                  )}
                  {p.id === personagemId && (
                    <span className="absolute top-2 right-2 h-8 w-8 rounded-full bg-primaria text-white grid place-items-center">
                      <Check className="h-5 w-5" />
                    </span>
                  )}
                </div>
                <span className="flex items-center gap-1 px-1">
                  <span className="font-semibold truncate">{p.nome}</span>
                  {p.padrao && <Etiqueta cor="acao">Padrão</Etiqueta>}
                </span>
              </button>
            ))}
          </div>
          {personagem && !personagem.aprovado && (
            <p className="text-sm text-[#92400E] bg-alerta-suave rounded-xl p-3">
              Esse personagem ainda não tem imagem aprovada. O vídeo fica mais consistente com uma imagem base.{" "}
              <Link href={`/personagens/${personagem.id}`} className="underline font-semibold">Aprovar imagem</Link>
            </p>
          )}
        </div>
      )}

      {passo === 1 && (
        <div className="space-y-3">
          <h2 className="text-h2">Qual produto?</h2>
          <label className="relative block">
            <span className="sr-only">Buscar</span>
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-texto-sec" />
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar produto" className="w-full h-12 rounded-card border border-borda bg-superficie pl-12 pr-4 outline-none focus:border-primaria" />
          </label>
          <div className="space-y-2" role="radiogroup">
            {filtrados.map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={p.id === produtoId}
                onClick={() => setProdutoId(p.id)}
                className={cn("w-full text-left rounded-card border-2 bg-superficie p-3 flex gap-3", p.id === produtoId ? "border-primaria" : "border-borda")}
              >
                <FotoProduto url={p.fotoAssinada} nome={p.nome} className="h-16 w-16" />
                <span className="flex-1 min-w-0 space-y-1">
                  <span className="font-semibold line-clamp-2 block">{p.nome}</span>
                  <span className="flex items-center gap-2 text-sm">
                    <span className="font-bold text-acao-escura">{moeda(p.preco_centavos)}</span>
                    <span className="text-primaria">+{moeda(p.comissao_estimada_centavos)}</span>
                    <span className="text-texto-sec">{numero(p.vendidos)} vend.</span>
                    <SetaTendencia tendencia={p.tendencia} />
                  </span>
                  <RiscoEtiqueta produto={p} />
                </span>
              </button>
            ))}
            {!filtrados.length && <Vazio titulo="Nenhum produto encontrado" acao={<Link href="/produtos/importar" className="text-primaria font-semibold">Importar por print</Link>} />}
          </div>
        </div>
      )}

      {passo === 2 && personagem && produto && (
        <Card className="p-4 space-y-4">
          <h2 className="text-h2">Tudo pronto para o roteiro</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-texto-sec">Personagem</dt><dd className="font-semibold text-right">{personagem.nome}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-texto-sec">Produto</dt><dd className="font-semibold text-right">{produto.nome}</dd></div>
          </dl>
          <p className="text-sm text-texto-sec">
            A IA escreve as falas em cenas de 8 segundos (gancho, demonstração, diferenciais, urgência e chamada final) usando só os dados reais do produto.
            Você revisa e edita antes de gastar créditos.
          </p>
          <Botao tamanho="lg" bloco variante="acao" onClick={gerarRoteiro} carregando={gerando}>
            <Sparkles className="h-5 w-5" /> {gerando ? "Escrevendo o roteiro..." : "Gerar roteiro (grátis)"}
          </Botao>
        </Card>
      )}

      <MensagemErro>{erro}</MensagemErro>

      <div className="flex gap-3">
        {passo > 0 && (
          <Botao variante="secundaria" tamanho="lg" className="flex-1" onClick={() => setPasso((p) => p - 1)} disabled={gerando}>
            Voltar
          </Botao>
        )}
        {passo < 2 && (
          <Botao tamanho="lg" className="flex-1" disabled={passo === 0 ? !personagemId : !produtoId} onClick={() => setPasso((p) => p + 1)}>
            Continuar
          </Botao>
        )}
      </div>
    </div>
  );
}
