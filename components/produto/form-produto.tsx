"use client";
import { useState } from "react";
import { Botao } from "@/components/ui/botao";
import { Campo, Entrada, MensagemErro, Selecao } from "@/components/ui/campos";
import { CATEGORIAS } from "@/lib/produtos";
import { reduzirImagem } from "@/lib/reduzir-imagem";

export interface ValoresProduto {
  id?: string;
  nome?: string | null;
  link_url?: string | null;
  categoria?: string | null;
  preco?: number | null; // reais
  comissao_percent?: number | null;
  vendidos?: number | null;
  nota?: number | null;
  avaliacoes?: number | null;
  promo_fim?: string | null; // ISO
  tendencia?: string | null;
  publico?: boolean;
}

/** ISO → valor de <input type="datetime-local"> no fuso do navegador */
function paraLocal(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const off = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - off).toISOString().slice(0, 16);
}

export function FormProduto({
  valores = {},
  acao,
  textoBotao = "Salvar produto",
  extras,
  modoAdmin,
  aoSalvar,
  comFoto = true,
}: {
  valores?: ValoresProduto;
  acao: (f: FormData) => Promise<{ ok: true; dados?: unknown } | { ok: false; erro: string }>;
  textoBotao?: string;
  extras?: Record<string, string>;
  modoAdmin?: boolean;
  aoSalvar?: (dados: unknown) => void;
  comFoto?: boolean;
}) {
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);
    setSalvando(true);
    const f = new FormData(e.currentTarget);
    const promo = String(f.get("promo_fim") ?? "");
    f.set("promo_fim", promo ? new Date(promo).toISOString() : ""); // envia com fuso correto
    const foto = f.get("foto");
    if (foto instanceof File && foto.size > 0) f.set("foto", await reduzirImagem(foto, 1600));
    Object.entries(extras ?? {}).forEach(([k, v]) => f.set(k, v));
    if (valores.id) f.set("id", valores.id);
    const r = await acao(f);
    setSalvando(false);
    if (!r.ok) return setErro(r.erro);
    aoSalvar?.(r.dados);
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <Campo rotulo="Nome do produto *" id="nome">
        <Entrada id="nome" name="nome" required defaultValue={valores.nome ?? ""} placeholder="Ex.: Garrafa térmica 1L" />
      </Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo rotulo="Preço (R$)" id="preco">
          <Entrada id="preco" name="preco" inputMode="decimal" defaultValue={valores.preco?.toString().replace(".", ",") ?? ""} placeholder="49,90" />
        </Campo>
        <Campo rotulo="Comissão (%)" id="comissao_percent">
          <Entrada id="comissao_percent" name="comissao_percent" inputMode="decimal" defaultValue={valores.comissao_percent ?? ""} placeholder="10" />
        </Campo>
        <Campo rotulo="Vendidos" id="vendidos">
          <Entrada id="vendidos" name="vendidos" inputMode="numeric" defaultValue={valores.vendidos ?? ""} placeholder="2300" />
        </Campo>
        <Campo rotulo="Nota (0 a 5)" id="nota">
          <Entrada id="nota" name="nota" inputMode="decimal" defaultValue={valores.nota ?? ""} placeholder="4,7" />
        </Campo>
        <Campo rotulo="Avaliações" id="avaliacoes">
          <Entrada id="avaliacoes" name="avaliacoes" inputMode="numeric" defaultValue={valores.avaliacoes ?? ""} placeholder="850" />
        </Campo>
        <Campo rotulo="Categoria" id="categoria">
          <Selecao id="categoria" name="categoria" defaultValue={valores.categoria ?? ""}>
            <option value="">Escolher</option>
            {CATEGORIAS.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Selecao>
        </Campo>
      </div>
      <Campo rotulo="Fim da promoção" id="promo_fim" dica="Deixe vazio se não houver promoção">
        <Entrada id="promo_fim" name="promo_fim" type="datetime-local" defaultValue={paraLocal(valores.promo_fim)} />
      </Campo>
      <Campo rotulo="Link do produto" id="link_url">
        <Entrada id="link_url" name="link_url" type="url" defaultValue={valores.link_url ?? ""} placeholder="https://..." />
      </Campo>
      {comFoto && (
        <Campo rotulo="Foto oficial do produto" id="foto" dica="Ajuda o vídeo a mostrar o produto igual ao real">
          <Entrada id="foto" name="foto" type="file" accept="image/png,image/jpeg,image/webp" className="py-2.5 h-auto" />
        </Campo>
      )}
      {modoAdmin && (
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Tendência" id="tendencia">
            <Selecao id="tendencia" name="tendencia" defaultValue={valores.tendencia ?? ""}>
              <option value="">Automática</option>
              <option value="subindo">Subindo</option>
              <option value="estavel">Estável</option>
              <option value="caindo">Caindo</option>
            </Selecao>
          </Campo>
          {!valores.id && (
            <label className="flex items-center gap-2 pt-7 text-label">
              <input type="checkbox" name="publico" defaultChecked className="h-5 w-5 accent-primaria" />
              Publicar para todos
            </label>
          )}
        </div>
      )}
      <MensagemErro>{erro}</MensagemErro>
      <Botao type="submit" tamanho="lg" bloco carregando={salvando}>
        {textoBotao}
      </Botao>
    </form>
  );
}
