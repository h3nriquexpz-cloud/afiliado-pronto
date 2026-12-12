"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Coins, Download, Film, Package, RefreshCw, Repeat, Sparkles, Trash2, AlertCircle } from "lucide-react";
import { criarClienteBrowser } from "@/lib/supabase/client";
import { Botao, BotaoLink } from "@/components/ui/botao";
import { Card, Secao } from "@/components/ui/card";
import { AreaTexto, MensagemErro } from "@/components/ui/campos";
import { StatusEtiqueta } from "@/components/ui/etiquetas";
import { Modal } from "@/components/ui/modal";
import { BotaoCopiar } from "@/components/ui/copiar";
import { AvisoIA } from "@/components/ui/aviso-ia";
import { BotaoFavorito } from "@/components/produto/botao-favorito";
import { BarraPassos } from "./barra-passos";
import { salvarRoteiro, excluirVideo } from "@/app/actions/videos";
import { cn } from "@/lib/cn";
import type { CenaVideo, ProjetoVideo } from "@/types";

type Cena = CenaVideo & { url: string | null };

const NOMES_BLOCO: Record<string, string> = {
  gancho: "Gancho",
  demonstracao: "Demonstração",
  diferenciais: "Diferenciais",
  urgencia: "Urgência",
  chamada_final: "Chamada final",
};

const palavras = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;

export function DetalheVideo({
  projeto,
  cenas,
  produtoNome,
  personagemNome,
  favorito,
  saldo,
  creditosPorCena,
}: {
  projeto: ProjetoVideo;
  cenas: Cena[];
  produtoNome: string;
  personagemNome: string;
  favorito: boolean;
  saldo: number;
  creditosPorCena: number;
}) {
  const router = useRouter();
  const emRevisao = cenas.every((c) => c.status === "pendente") && !cenas.some((c) => c.provedor_job_id);
  const gerandoAlguma = cenas.some((c) => c.status === "gerando");

  /* ----------------------- tempo real + polling ----------------------- */
  const atualizar = useCallback(() => router.refresh(), [router]);
  useEffect(() => {
    const supabase = criarClienteBrowser();
    const canal = supabase
      .channel(`video-${projeto.id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "cenas_video", filter: `projeto_id=eq.${projeto.id}` }, atualizar)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "projetos_video", filter: `id=eq.${projeto.id}` }, atualizar)
      .subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
  }, [projeto.id, atualizar]);

  useEffect(() => {
    if (!gerandoAlguma) return;
    const t = setInterval(async () => {
      await fetch(`/api/videos/${projeto.id}/status`, { method: "POST" }).catch(() => null);
      router.refresh();
    }, 10_000);
    return () => clearInterval(t);
  }, [gerandoAlguma, projeto.id, router]);

  return emRevisao ? (
    <EditorRoteiro projeto={projeto} cenas={cenas} saldo={saldo} creditosPorCena={creditosPorCena} produtoNome={produtoNome} personagemNome={personagemNome} />
  ) : (
    <Resultado projeto={projeto} cenas={cenas} produtoNome={produtoNome} personagemNome={personagemNome} favorito={favorito} saldo={saldo} creditosPorCena={creditosPorCena} />
  );
}

/* ============================ Passo 3: revisar ============================ */

function EditorRoteiro({
  projeto, cenas, saldo, creditosPorCena, produtoNome, personagemNome,
}: { projeto: ProjetoVideo; cenas: Cena[]; saldo: number; creditosPorCena: number; produtoNome: string; personagemNome: string }) {
  const router = useRouter();
  const [falas, setFalas] = useState<Record<string, string>>(Object.fromEntries(cenas.map((c) => [c.id, c.fala ?? ""])));
  const [legenda, setLegenda] = useState(projeto.legenda ?? "");
  const [hashtags, setHashtags] = useState(projeto.hashtags ?? "");
  const [confirmar, setConfirmar] = useState(false);
  const [ocupado, setOcupado] = useState<null | "salvar" | "gerar" | "excluir">(null);
  const [erro, setErro] = useState<string | null>(null);
  const [semSaldo, setSemSaldo] = useState(false);

  const custo = cenas.length * creditosPorCena;
  const faltam = Math.max(0, custo - saldo);

  async function salvar() {
    setErro(null);
    const r = await salvarRoteiro(projeto.id, cenas.map((c) => ({ id: c.id, fala: falas[c.id] })), legenda, hashtags);
    if (!r.ok) {
      setErro(r.erro);
      return false;
    }
    return true;
  }

  async function gerar() {
    setOcupado("gerar");
    if (!(await salvar())) {
      setOcupado(null);
      setConfirmar(false);
      return;
    }
    const r = await fetch(`/api/videos/${projeto.id}/gerar`, { method: "POST" });
    const corpo = await r.json().catch(() => ({}));
    setOcupado(null);
    setConfirmar(false);
    if (r.status === 402) return setSemSaldo(true);
    if (!r.ok) return setErro(corpo.erro ?? "Não foi possível iniciar a geração.");
    if (corpo.falhas?.length) setErro(`Algumas cenas falharam e os créditos foram devolvidos: ${corpo.falhas.join(" | ")}`);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <BarraPassos atual={2} />
      <div>
        <h1 className="text-h1">Revise o roteiro</h1>
        <p className="text-texto-sec">{personagemNome} apresentando “{produtoNome}”. Edite as falas à vontade.</p>
      </div>

      <div className="space-y-3">
        {cenas.map((c) => {
          const n = palavras(falas[c.id] ?? "");
          return (
            <Card key={c.id} className="p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">Cena {c.ordem} · {c.duracao_seg}s</p>
                <span className="text-xs text-texto-sec">{(c.bloco ?? "").split(",").map((b) => NOMES_BLOCO[b] ?? b).join(" + ")}</span>
              </div>
              <label className="sr-only" htmlFor={`fala-${c.id}`}>Fala da cena {c.ordem}</label>
              <AreaTexto id={`fala-${c.id}`} value={falas[c.id]} onChange={(e) => setFalas((f) => ({ ...f, [c.id]: e.target.value }))} className="min-h-[88px]" />
              <p className={cn("text-xs text-right", n > 20 ? "text-erro font-semibold" : "text-texto-sec")}>
                {n} palavras {n > 20 && "— pode não caber em 8 segundos"}
              </p>
            </Card>
          );
        })}
      </div>

      <Card className="p-4 space-y-3">
        <label className="block space-y-1.5">
          <span className="text-label">Legenda do post</span>
          <AreaTexto value={legenda} onChange={(e) => setLegenda(e.target.value)} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-label">Hashtags</span>
          <AreaTexto value={hashtags} onChange={(e) => setHashtags(e.target.value)} className="min-h-[64px]" />
        </label>
      </Card>

      <MensagemErro>{erro}</MensagemErro>

      <Card className="p-4 space-y-3 border-acao/30 bg-acao-suave">
        <div className="flex items-center justify-between">
          <span className="text-texto-sec">Custo estimado</span>
          <span className="inline-flex items-center gap-1.5 text-lg font-bold text-acao-escura">
            <Coins className="h-5 w-5" /> {custo} créditos
          </span>
        </div>
        <p className="text-xs text-texto-sec">{cenas.length} cenas × {creditosPorCena} créditos. Se alguma cena falhar, os créditos dela voltam para você.</p>
        <Botao variante="acao" tamanho="lg" bloco onClick={() => setConfirmar(true)}>
          <Sparkles className="h-5 w-5" /> Gerar vídeo
        </Botao>
        <div className="flex gap-2">
          <Botao variante="secundaria" className="flex-1" carregando={ocupado === "salvar"} onClick={async () => { setOcupado("salvar"); await salvar(); setOcupado(null); router.refresh(); }}>
            Salvar rascunho
          </Botao>
          <Botao variante="perigo" carregando={ocupado === "excluir"} aria-label="Excluir" onClick={async () => {
            if (!confirm("Excluir este roteiro?")) return;
            setOcupado("excluir");
            const r = await excluirVideo(projeto.id);
            if (r.ok) router.push("/videos"); else { setErro(r.erro); setOcupado(null); }
          }}>
            <Trash2 className="h-4 w-4" />
          </Botao>
        </div>
      </Card>

      <Modal aberto={confirmar} aoFechar={() => setConfirmar(false)} titulo="Confirmar geração">
        <dl className="space-y-2">
          <div className="flex justify-between"><dt className="text-texto-sec">Custo</dt><dd className="font-bold">{custo} créditos</dd></div>
          <div className="flex justify-between"><dt className="text-texto-sec">Seu saldo</dt><dd className="font-semibold">{saldo} créditos</dd></div>
          <div className="flex justify-between"><dt className="text-texto-sec">Saldo depois</dt><dd className={cn("font-semibold", faltam ? "text-erro" : "text-sucesso")}>{saldo - custo} créditos</dd></div>
        </dl>
        {faltam > 0 ? (
          <>
            <p className="rounded-xl bg-erro-suave text-erro text-sm p-3">Faltam {faltam} créditos para gerar este vídeo.</p>
            <BotaoLink href="/creditos" variante="acao" tamanho="lg" bloco><Coins className="h-5 w-5" /> Comprar créditos</BotaoLink>
          </>
        ) : (
          <>
            <p className="text-sm text-texto-sec">Cada cena leva alguns minutos. Pode sair desta tela: avisamos quando terminar.</p>
            <Botao variante="acao" tamanho="lg" bloco carregando={ocupado === "gerar"} onClick={gerar}>Confirmar e gerar</Botao>
          </>
        )}
      </Modal>

      <Modal aberto={semSaldo} aoFechar={() => setSemSaldo(false)} titulo="Créditos insuficientes">
        <p className="text-texto-sec">Seu saldo não é suficiente para gerar este vídeo. Compre créditos com Pix ou cartão e volte aqui.</p>
        <BotaoLink href="/creditos" variante="acao" tamanho="lg" bloco><Coins className="h-5 w-5" /> Comprar créditos</BotaoLink>
      </Modal>
    </div>
  );
}

/* ============================ Resultado / download ============================ */

function Resultado({
  projeto, cenas, produtoNome, personagemNome, favorito, saldo, creditosPorCena,
}: { projeto: ProjetoVideo; cenas: Cena[]; produtoNome: string; personagemNome: string; favorito: boolean; saldo: number; creditosPorCena: number }) {
  const router = useRouter();
  const prontas = cenas.filter((c) => c.status === "pronta");
  const comErro = cenas.filter((c) => c.status === "erro");
  const pendentes = cenas.filter((c) => c.status === "pendente");
  const [selecionada, setSelecionada] = useState<string | null>(prontas[0]?.id ?? null);
  const [refazer, setRefazer] = useState<Cena | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const player = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!selecionada && prontas[0]) setSelecionada(prontas[0].id);
  }, [prontas, selecionada]);

  const atual = useMemo(() => cenas.find((c) => c.id === selecionada && c.url), [cenas, selecionada]);

  // ao terminar uma cena, toca a próxima pronta (prévia do vídeo completo)
  function proxima() {
    const i = prontas.findIndex((c) => c.id === selecionada);
    const prox = prontas[i + 1];
    if (prox) setSelecionada(prox.id);
  }

  async function confirmarRefazer() {
    if (!refazer) return;
    setOcupado(refazer.id);
    setErro(null);
    const r = await fetch(`/api/cenas/${refazer.id}/refazer`, { method: "POST" });
    const corpo = await r.json().catch(() => ({}));
    setOcupado(null);
    setRefazer(null);
    if (!r.ok) return setErro(r.status === 402 ? "Créditos insuficientes para refazer a cena." : corpo.erro ?? "Não foi possível refazer.");
    router.refresh();
  }

  async function tentarDeNovo() {
    setOcupado("todas");
    setErro(null);
    const r = await fetch(`/api/videos/${projeto.id}/gerar`, { method: "POST" });
    const corpo = await r.json().catch(() => ({}));
    setOcupado(null);
    if (!r.ok) return setErro(r.status === 402 ? "Créditos insuficientes. Compre mais créditos para continuar." : corpo.erro);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <h1 className="text-h1 leading-tight">{projeto.titulo ?? produtoNome}</h1>
          <p className="text-texto-sec text-sm">{personagemNome} · {cenas.length} cenas de 8s</p>
          <StatusEtiqueta status={projeto.status} />
        </div>
        <BotaoFavorito id={projeto.id} inicial={favorito} tipo="video" />
      </div>

      <AvisoIA />

      {/* player vertical */}
      <div className="mx-auto w-full max-w-[280px] aspect-[9/16] rounded-card overflow-hidden bg-texto grid place-items-center shadow-flutuante">
        {atual?.url ? (
          <video key={atual.id} ref={player} src={atual.url} controls autoPlay playsInline onEnded={proxima} className="h-full w-full object-contain" />
        ) : (
          <div className="text-center text-white/80 p-6 space-y-2">
            <Film className="h-10 w-10 mx-auto" />
            <p className="text-sm">{cenas.some((c) => c.status === "gerando") ? "Gerando as cenas... a tela atualiza sozinha." : "Nenhuma cena pronta ainda."}</p>
          </div>
        )}
      </div>

      <MensagemErro>{erro}</MensagemErro>
      {(comErro.length > 0 || pendentes.length > 0) && (
        <Botao variante="acao" bloco carregando={ocupado === "todas"} onClick={tentarDeNovo}>
          <RefreshCw className="h-4 w-4" /> Gerar {comErro.length + pendentes.length} cena(s) restante(s) · {(comErro.length + pendentes.length) * creditosPorCena} créditos
        </Botao>
      )}

      <Secao titulo="Cenas">
        <ul className="space-y-2">
          {cenas.map((c) => (
            <li key={c.id}>
              <Card className={cn("p-3 flex gap-3", c.id === selecionada && "border-primaria")}>
                <button
                  type="button"
                  disabled={!c.url}
                  onClick={() => setSelecionada(c.id)}
                  className="h-20 w-[45px] rounded-lg overflow-hidden bg-texto/90 grid place-items-center shrink-0"
                  aria-label={`Assistir cena ${c.ordem}`}
                >
                  {c.url ? <video src={`${c.url}#t=0.5`} preload="metadata" muted playsInline className="h-full w-full object-cover" /> : c.status === "erro" ? <AlertCircle className="h-5 w-5 text-erro" /> : <Film className="h-5 w-5 text-white/60" />}
                </button>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">Cena {c.ordem}</span>
                    <StatusEtiqueta status={c.status} />
                  </div>
                  <p className="text-sm text-texto-sec line-clamp-2">{c.fala}</p>
                  <div className="flex gap-2">
                    {c.status === "pronta" && (
                      <a href={`/api/cenas/${c.id}/baixar`} className="inline-flex items-center gap-1 h-9 px-3 rounded-xl border border-borda text-label">
                        <Download className="h-4 w-4" /> Baixar
                      </a>
                    )}
                    {(c.status === "pronta" || c.status === "erro") && (
                      <button type="button" onClick={() => setRefazer(c)} disabled={ocupado === c.id} className="inline-flex items-center gap-1 h-9 px-3 rounded-xl border border-borda text-label disabled:opacity-50">
                        <RefreshCw className={cn("h-4 w-4", ocupado === c.id && "animate-spin")} /> Refazer cena
                      </button>
                    )}
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      </Secao>

      <Secao titulo="Legenda e hashtags">
        <Card className="p-4 space-y-3">
          <p className="whitespace-pre-wrap">{projeto.legenda}</p>
          <BotaoCopiar texto={projeto.legenda ?? ""} rotulo="Copiar legenda" />
          <hr className="border-borda" />
          <p className="text-primaria font-medium break-words">{projeto.hashtags}</p>
          <BotaoCopiar texto={projeto.hashtags ?? ""} rotulo="Copiar hashtags" />
        </Card>
      </Secao>

      <div className="space-y-2">
        <a
          href={prontas.length ? `/api/videos/${projeto.id}/pacote` : undefined}
          aria-disabled={!prontas.length}
          className={cn("flex items-center justify-center gap-2 h-14 rounded-card font-semibold text-white", prontas.length ? "bg-primaria" : "bg-primaria/50 pointer-events-none")}
        >
          <Package className="h-5 w-5" /> Baixar tudo (cenas, legenda, roteiro)
        </a>
        <Link href={`/videos/novo?reusar=${projeto.id}`} className="flex items-center justify-center gap-2 h-12 rounded-xl border border-borda bg-superficie font-semibold">
          <Repeat className="h-4 w-4" /> Usar este roteiro com outro produto
        </Link>
      </div>

      <Modal aberto={!!refazer} aoFechar={() => setRefazer(null)} titulo={`Refazer cena ${refazer?.ordem ?? ""}`}>
        <p className="text-texto-sec">Vamos gerar esta cena de novo com a mesma fala. Custa {creditosPorCena} créditos (seu saldo: {saldo}).</p>
        {saldo < creditosPorCena ? (
          <BotaoLink href="/creditos" variante="acao" tamanho="lg" bloco><Coins className="h-5 w-5" /> Comprar créditos</BotaoLink>
        ) : (
          <Botao variante="acao" tamanho="lg" bloco carregando={!!ocupado} onClick={confirmarRefazer}>Refazer por {creditosPorCena} créditos</Botao>
        )}
      </Modal>
    </div>
  );
}
