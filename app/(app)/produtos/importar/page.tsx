"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Camera, ImageUp, Sparkles, Info } from "lucide-react";
import { CabecalhoPagina, Card } from "@/components/ui/card";
import { Botao } from "@/components/ui/botao";
import { Campo, Entrada, MensagemErro } from "@/components/ui/campos";
import { FormProduto, type ValoresProduto } from "@/components/produto/form-produto";
import { confirmarImportacao } from "@/app/actions/produtos";
import { reduzirImagem } from "@/lib/reduzir-imagem";

interface Extraido {
  nome: string | null;
  preco: number | null;
  comissao_percent: number | null;
  vendidos: number | null;
  nota: number | null;
  avaliacoes: number | null;
  categoria: string | null;
  promo_fim: string | null;
  observacoes: string | null;
}

/** Req. 14: importar por print. A IA preenche; o usuário confere antes de salvar. */
export default function ImportarProduto() {
  const router = useRouter();
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [previa, setPrevia] = useState<string | null>(null);
  const [link, setLink] = useState("");
  const [lendo, setLendo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<{ importacaoId: string; dados: Extraido } | null>(null);

  function escolher(f: File | null) {
    setArquivo(f);
    setResultado(null);
    setPrevia(f ? URL.createObjectURL(f) : null);
  }

  async function ler() {
    if (!arquivo) return;
    setErro(null);
    setLendo(true);
    const f = new FormData();
    f.set("imagem", await reduzirImagem(arquivo));
    if (link) f.set("link", link);
    const r = await fetch("/api/produtos/ler-print", { method: "POST", body: f });
    const corpo = await r.json().catch(() => ({}));
    setLendo(false);
    if (!r.ok) return setErro(corpo.erro ?? "Não foi possível ler o print.");
    setResultado(corpo);
  }

  const valores: ValoresProduto | undefined = resultado
    ? { ...resultado.dados, link_url: link || null }
    : undefined;

  return (
    <>
      <CabecalhoPagina
        titulo="Importar por print"
        subtitulo="Tire um print da página do produto e a IA preenche os dados para você conferir."
        voltar={
          <Link href="/produtos" className="inline-flex items-center gap-1 text-label text-texto-sec">
            <ArrowLeft className="h-4 w-4" /> Produtos
          </Link>
        }
      />

      <Card className="p-4 space-y-4">
        <label className="flex flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-borda bg-fundo min-h-[180px] p-4 cursor-pointer text-center">
          {previa ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previa} alt="Print enviado" className="max-h-72 rounded-xl object-contain" />
          ) : (
            <>
              <span className="h-12 w-12 rounded-full bg-primaria-suave text-primaria grid place-items-center">
                <ImageUp className="h-6 w-6" />
              </span>
              <span className="font-semibold">Enviar print da página</span>
              <span className="text-sm text-texto-sec">JPG, PNG ou WEBP, até 8 MB</span>
            </>
          )}
          <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => escolher(e.target.files?.[0] ?? null)} />
        </label>
        <Campo rotulo="Link do produto (opcional)" id="link">
          <Entrada id="link" type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://..." />
        </Campo>
        <MensagemErro>{erro}</MensagemErro>
        <Botao tamanho="lg" bloco onClick={ler} disabled={!arquivo} carregando={lendo}>
          {lendo ? "Lendo o print..." : resultado ? <><Camera className="h-5 w-5" /> Ler de novo</> : <><Sparkles className="h-5 w-5" /> Ler dados do print</>}
        </Botao>
      </Card>

      {resultado && (
        <Card className="p-4 space-y-4">
          <div className="space-y-1">
            <h2 className="text-h2">Confira os dados</h2>
            <p className="text-sm text-texto-sec">Corrija o que estiver errado. Campos em branco não apareceram no print.</p>
          </div>
          {resultado.dados.observacoes && (
            <p className="flex gap-2 rounded-xl bg-alerta-suave text-[#92400E] text-sm p-3">
              <Info className="h-4 w-4 shrink-0 mt-0.5" />
              {resultado.dados.observacoes}
            </p>
          )}
          <FormProduto
            key={resultado.importacaoId}
            valores={valores}
            acao={confirmarImportacao}
            extras={{ importacao_id: resultado.importacaoId }}
            textoBotao="Confirmar e salvar"
            aoSalvar={() => {
              router.push("/produtos?escopo=meus");
              router.refresh();
            }}
          />
        </Card>
      )}
    </>
  );
}
