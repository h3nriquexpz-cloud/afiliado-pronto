"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Botao } from "@/components/ui/botao";
import { Card } from "@/components/ui/card";
import { Campo, Entrada, MensagemErro } from "@/components/ui/campos";
import { salvarPlano } from "@/app/actions/admin";
import type { Plano } from "@/types";

export function FormPlano({ plano }: { plano?: Plano }) {
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const id = plano?.id ?? "novo";

  return (
    <Card className="p-4">
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setErro(null);
          setOk(false);
          setSalvando(true);
          const form = e.currentTarget;
          const f = new FormData(form);
          if (plano) f.set("id", plano.id);
          const r = await salvarPlano(f);
          setSalvando(false);
          if (!r.ok) return setErro(r.erro);
          setOk(true);
          if (!plano) form.reset();
          router.refresh();
        }}
      >
        <p className="font-semibold">{plano ? plano.nome : "Novo plano"}</p>
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Nome" id={`nome-${id}`}><Entrada id={`nome-${id}`} name="nome" defaultValue={plano?.nome} required /></Campo>
          <Campo rotulo="Preço mensal (R$)" id={`preco-${id}`}><Entrada id={`preco-${id}`} name="preco" inputMode="decimal" defaultValue={plano ? (plano.preco_centavos / 100).toFixed(2).replace(".", ",") : ""} placeholder="0 = grátis" /></Campo>
          <Campo rotulo="Créditos por mês" id={`cred-${id}`}><Entrada id={`cred-${id}`} name="creditos_mensais" type="number" min={0} defaultValue={plano?.creditos_mensais} required /></Campo>
          <Campo rotulo="Descrição" id={`desc-${id}`}><Entrada id={`desc-${id}`} name="descricao" defaultValue={plano?.descricao ?? ""} /></Campo>
        </div>
        <label className="flex items-center gap-2 text-label">
          <input type="checkbox" name="ativo" defaultChecked={plano?.ativo ?? true} className="h-5 w-5 accent-primaria" /> Ativo (visível para os clientes)
        </label>
        <MensagemErro>{erro}</MensagemErro>
        {ok && <p className="text-sm text-sucesso">Salvo!</p>}
        <Botao type="submit" carregando={salvando}>{plano ? "Salvar" : "Criar plano"}</Botao>
      </form>
    </Card>
  );
}
