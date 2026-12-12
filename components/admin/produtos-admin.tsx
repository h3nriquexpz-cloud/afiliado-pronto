"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Archive, ArchiveRestore, Globe, Lock, Pencil, Plus } from "lucide-react";
import { Botao } from "@/components/ui/botao";
import { Modal } from "@/components/ui/modal";
import { Etiqueta, SetaTendencia } from "@/components/ui/etiquetas";
import { FormProduto } from "@/components/produto/form-produto";
import { RiscoEtiqueta } from "@/components/produto/produto-card";
import { arquivarProduto, publicarProduto, salvarProdutoCurado } from "@/app/actions/admin";
import { moeda, numero } from "@/lib/format";
import type { Produto } from "@/types";

export function NovoProdutoAdmin() {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <Botao onClick={() => setAberto(true)}><Plus className="h-4 w-4" /> Novo produto</Botao>
      <Modal aberto={aberto} aoFechar={() => setAberto(false)} titulo="Novo produto na curadoria">
        <div className="max-h-[70vh] overflow-y-auto -mx-1 px-1">
          <FormProduto modoAdmin acao={salvarProdutoCurado} aoSalvar={() => { setAberto(false); router.refresh(); }} />
        </div>
      </Modal>
    </>
  );
}

export function LinhaProduto({ p, autor }: { p: Produto; autor: string }) {
  const router = useRouter();
  const [editar, setEditar] = useState(false);
  const [pendente, iniciar] = useTransition();
  const agir = (fn: () => Promise<unknown>) => iniciar(async () => { await fn(); router.refresh(); });

  return (
    <tr className={p.status === "arquivado" ? "opacity-50" : undefined}>
      <td className="px-4 py-3 min-w-[220px]">
        <p className="font-medium">{p.nome}</p>
        <p className="text-xs text-texto-sec">{p.categoria ?? "—"} · por {autor}</p>
        <div className="mt-1"><RiscoEtiqueta produto={p} /></div>
      </td>
      <td className="px-4 py-3">{p.publico ? <Etiqueta cor="sucesso"><Globe className="h-3.5 w-3.5" /> Público</Etiqueta> : <Etiqueta><Lock className="h-3.5 w-3.5" /> Privado</Etiqueta>}</td>
      <td className="px-4 py-3 tabular-nums">{moeda(p.preco_centavos)}</td>
      <td className="px-4 py-3 tabular-nums">{p.comissao_percent ?? "—"}% · {moeda(p.comissao_estimada_centavos)}</td>
      <td className="px-4 py-3 tabular-nums">{numero(p.vendidos)}</td>
      <td className="px-4 py-3 tabular-nums">{p.nota ?? "—"} ({numero(p.avaliacoes)})</td>
      <td className="px-4 py-3"><SetaTendencia tendencia={p.tendencia} comTexto /></td>
      <td className="px-4 py-3">
        <div className="flex gap-1.5">
          <Botao tamanho="sm" variante={p.publico ? "secundaria" : "primaria"} disabled={pendente} onClick={() => agir(() => publicarProduto(p.id, !p.publico))}>
            {p.publico ? "Despublicar" : "Publicar para todos"}
          </Botao>
          <Botao tamanho="sm" variante="secundaria" aria-label="Editar" onClick={() => setEditar(true)}><Pencil className="h-4 w-4" /></Botao>
          <Botao tamanho="sm" variante="secundaria" aria-label={p.status === "arquivado" ? "Reativar" : "Arquivar"} disabled={pendente} onClick={() => agir(() => arquivarProduto(p.id, p.status !== "arquivado"))}>
            {p.status === "arquivado" ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
          </Botao>
        </div>
        <Modal aberto={editar} aoFechar={() => setEditar(false)} titulo="Editar produto">
          <div className="max-h-[70vh] overflow-y-auto -mx-1 px-1">
            <FormProduto
              modoAdmin
              valores={{ ...p, preco: p.preco_centavos != null ? p.preco_centavos / 100 : null }}
              acao={salvarProdutoCurado}
              aoSalvar={() => { setEditar(false); router.refresh(); }}
            />
          </div>
        </Modal>
      </td>
    </tr>
  );
}
