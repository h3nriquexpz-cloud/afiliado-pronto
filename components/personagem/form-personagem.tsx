"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ImagePlus, RefreshCw, Sparkles, Upload } from "lucide-react";
import { Botao } from "@/components/ui/botao";
import { Card } from "@/components/ui/card";
import { AreaTexto, Campo, Entrada, MensagemErro, Selecao } from "@/components/ui/campos";
import { aprovarImagem, enviarImagemPropria, salvarPersonagem } from "@/app/actions/personagens";
import { SUGESTOES_PERSONAGEM } from "./sugestoes";
import { cn } from "@/lib/cn";
import { reduzirImagem } from "@/lib/reduzir-imagem";

export interface ValoresPersonagem {
  id?: string;
  nome?: string;
  descricao?: string | null;
  prompt_imagem?: string | null;
  cenario?: string | null;
  estilo_voz?: string | null;
  idioma?: string;
  imagem_base_url?: string | null;
  versoes?: { caminho: string; url: string | null }[];
}

const PASSOS = ["Quem é", "Aparência", "Imagem"];

export function FormPersonagem({ inicial = {}, custoImagem }: { inicial?: ValoresPersonagem; custoImagem: number }) {
  const router = useRouter();
  const [passo, setPasso] = useState(0);
  const [v, setV] = useState<ValoresPersonagem>({ idioma: "pt-BR", ...inicial });
  const [id, setId] = useState(inicial.id);
  const [versoes, setVersoes] = useState(inicial.versoes ?? []);
  const [escolhida, setEscolhida] = useState<string | null>(inicial.imagem_base_url ?? null);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<null | "salvar" | "gerar" | "aprovar" | "enviar">(null);

  const set = (k: keyof ValoresPersonagem) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setV((o) => ({ ...o, [k]: e.target.value }));

  async function salvar() {
    setErro(null);
    if (!v.nome?.trim()) return setErro("Dê um nome ao personagem.");
    setOcupado("salvar");
    const f = new FormData();
    if (id) f.set("id", id);
    (["nome", "descricao", "prompt_imagem", "cenario", "estilo_voz", "idioma"] as const).forEach((k) => f.set(k, (v[k] as string) ?? ""));
    const r = await salvarPersonagem(f);
    setOcupado(null);
    if (!r.ok) return setErro(r.erro);
    setId(r.dados!.id);
    return r.dados!.id;
  }

  async function avancar() {
    setErro(null);
    if (passo === 0 && !v.nome?.trim()) return setErro("Dê um nome ao personagem.");
    if (passo === 1) {
      if (!v.prompt_imagem?.trim()) return setErro("Descreva a aparência para gerar a imagem.");
      const ok = await salvar();
      if (!ok) return;
    }
    setPasso((p) => p + 1);
  }

  async function gerar() {
    if (!id) return;
    setErro(null);
    setOcupado("gerar");
    const r = await fetch("/api/personagens/imagem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ personagemId: id }) });
    const corpo = await r.json().catch(() => ({}));
    setOcupado(null);
    if (!r.ok) return setErro(corpo.erro ?? "Não foi possível gerar a imagem.");
    setVersoes((o) => [...corpo.novas, ...o]);
    setEscolhida(corpo.novas[0]?.caminho ?? null);
    router.refresh();
  }

  async function aprovar() {
    if (!id || !escolhida) return;
    setOcupado("aprovar");
    const r = await aprovarImagem(id, escolhida);
    setOcupado(null);
    if (!r.ok) return setErro(r.erro);
    router.push("/personagens");
    router.refresh();
  }

  async function enviarPropria(arquivo: File | undefined) {
    if (!id || !arquivo) return;
    setErro(null);
    setOcupado("enviar");
    const f = new FormData();
    f.set("id", id);
    f.set("arquivo", await reduzirImagem(arquivo, 1600));
    const r = await enviarImagemPropria(f);
    setOcupado(null);
    if (!r.ok) return setErro(r.erro);
    router.push("/personagens");
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <ol className="grid grid-cols-3 gap-2" aria-label="Etapas">
        {PASSOS.map((p, i) => (
          <li key={p} className="space-y-1.5">
            <div className={cn("h-1.5 rounded-full", i <= passo ? "bg-primaria" : "bg-borda")} />
            <span className={cn("text-label", i === passo ? "text-primaria" : "text-texto-sec")}>
              {i + 1}. {p}
            </span>
          </li>
        ))}
      </ol>

      {passo === 0 && (
        <Card className="p-4 space-y-4">
          <Campo rotulo="Nome do personagem" id="nome">
            <Entrada id="nome" value={v.nome ?? ""} onChange={set("nome")} placeholder="Ex.: Bia da Casa" />
          </Campo>
          <div className="space-y-2">
            <p className="text-label">Estilo — escolha um pronto ou escreva o seu</p>
            <div className="flex flex-wrap gap-2">
              {SUGESTOES_PERSONAGEM.map((s) => (
                <button
                  key={s.rotulo}
                  type="button"
                  onClick={() => setV((o) => ({ ...o, descricao: s.descricao, prompt_imagem: s.prompt_imagem, cenario: s.cenario, estilo_voz: s.estilo_voz }))}
                  className={cn(
                    "px-3.5 py-2 rounded-full border text-label text-left",
                    v.descricao === s.descricao ? "bg-primaria text-white border-primaria" : "bg-superficie border-borda",
                  )}
                >
                  {s.rotulo}
                </button>
              ))}
            </div>
          </div>
          <Campo rotulo="Personalidade e jeito de falar" id="descricao">
            <AreaTexto id="descricao" value={v.descricao ?? ""} onChange={set("descricao")} placeholder="Ex.: amiga que dá dica de casa, simpática e prática" />
          </Campo>
        </Card>
      )}

      {passo === 1 && (
        <Card className="p-4 space-y-4">
          <Campo rotulo="Aparência" id="prompt_imagem" dica="Idade, cabelo, roupa, expressão. Quanto mais detalhe, mais parecido fica em todas as cenas.">
            <AreaTexto id="prompt_imagem" value={v.prompt_imagem ?? ""} onChange={set("prompt_imagem")} />
          </Campo>
          <Campo rotulo="Cenário" id="cenario">
            <Entrada id="cenario" value={v.cenario ?? ""} onChange={set("cenario")} placeholder="Ex.: cozinha clara e organizada" />
          </Campo>
          <Campo rotulo="Voz" id="estilo_voz">
            <Entrada id="estilo_voz" value={v.estilo_voz ?? ""} onChange={set("estilo_voz")} placeholder="Ex.: feminina, animada e acolhedora" />
          </Campo>
          <Campo rotulo="Idioma das falas" id="idioma">
            <Selecao id="idioma" value={v.idioma} onChange={set("idioma")}>
              <option value="pt-BR">Português (Brasil)</option>
              <option value="es">Espanhol</option>
              <option value="en">Inglês</option>
            </Selecao>
          </Campo>
        </Card>
      )}

      {passo === 2 && (
        <Card className="p-4 space-y-4">
          <div className="space-y-1">
            <h2 className="text-h2">Imagem do personagem</h2>
            <p className="text-sm text-texto-sec">Gere versões até gostar de uma. Ela será a base de todas as cenas.</p>
          </div>
          <Botao tamanho="lg" bloco onClick={gerar} carregando={ocupado === "gerar"} variante={versoes.length ? "secundaria" : "primaria"}>
            {versoes.length ? <RefreshCw className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
            {versoes.length ? "Gerar novas versões" : "Gerar imagem"}
            {custoImagem > 0 && <span className="font-normal opacity-80">({custoImagem} crédito{custoImagem > 1 ? "s" : ""})</span>}
          </Botao>

          {versoes.length > 0 && (
            <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Versões geradas">
              {versoes.map((ver) => (
                <button
                  key={ver.caminho}
                  type="button"
                  role="radio"
                  aria-checked={escolhida === ver.caminho}
                  onClick={() => setEscolhida(ver.caminho)}
                  className={cn("relative aspect-[9/16] rounded-card overflow-hidden border-4", escolhida === ver.caminho ? "border-primaria" : "border-transparent")}
                >
                  {ver.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={ver.url} alt="Versão gerada" className="h-full w-full object-cover" />
                  ) : (
                    <span className="h-full w-full grid place-items-center bg-fundo text-texto-sec text-sm">Sem prévia</span>
                  )}
                  {escolhida === ver.caminho && (
                    <span className="absolute top-2 right-2 h-8 w-8 rounded-full bg-primaria text-white grid place-items-center">
                      <Check className="h-5 w-5" />
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

          <Botao tamanho="lg" bloco variante="acao" disabled={!escolhida} carregando={ocupado === "aprovar"} onClick={aprovar}>
            <Check className="h-5 w-5" /> Aprovar personagem
          </Botao>

          <div className="relative text-center text-sm text-texto-sec before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-borda">
            <span className="relative bg-superficie px-3">ou</span>
          </div>
          <label className="flex items-center justify-center gap-2 h-12 rounded-xl border border-borda cursor-pointer font-semibold">
            {ocupado === "enviar" ? <Upload className="h-5 w-5 animate-pulse" /> : <ImagePlus className="h-5 w-5" />}
            Enviar uma imagem minha
            <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => enviarPropria(e.target.files?.[0])} />
          </label>
          <p className="text-xs text-texto-sec text-center">Use apenas imagens que você tem direito de usar. Não use foto de outra pessoa sem autorização.</p>
        </Card>
      )}

      <MensagemErro>{erro}</MensagemErro>

      <div className="flex gap-3">
        {passo > 0 && (
          <Botao variante="secundaria" tamanho="lg" className="flex-1" onClick={() => setPasso((p) => p - 1)}>
            Voltar
          </Botao>
        )}
        {passo < 2 && (
          <Botao tamanho="lg" className="flex-1" onClick={avancar} carregando={ocupado === "salvar"}>
            Continuar
          </Botao>
        )}
      </div>
    </div>
  );
}
