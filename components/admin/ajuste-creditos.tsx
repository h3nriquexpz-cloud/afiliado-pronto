"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Botao } from "@/components/ui/botao";
import { Modal } from "@/components/ui/modal";
import { Campo, Entrada, MensagemErro } from "@/components/ui/campos";
import { ajustarCreditos } from "@/app/actions/admin";

export function AjusteCreditos({ userId, nome, saldo }: { userId: string; nome: string; saldo: number }) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  return (
    <>
      <Botao variante="secundaria" tamanho="sm" onClick={() => setAberto(true)}>Ajustar</Botao>
      <Modal aberto={aberto} aoFechar={() => setAberto(false)} titulo={`Ajustar créditos de ${nome}`}>
        <p className="text-sm text-texto-sec">Saldo atual: {saldo}. Use número negativo para retirar. Fica registrado no extrato.</p>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setErro(null);
            setSalvando(true);
            const f = new FormData(e.currentTarget);
            f.set("user_id", userId);
            const r = await ajustarCreditos(f);
            setSalvando(false);
            if (!r.ok) return setErro(r.erro);
            setAberto(false);
            router.refresh();
          }}
        >
          <Campo rotulo="Quantidade" id="quantidade">
            <Entrada id="quantidade" name="quantidade" type="number" required placeholder="Ex.: 50 ou -20" />
          </Campo>
          <Campo rotulo="Motivo" id="motivo">
            <Entrada id="motivo" name="motivo" required placeholder="Ex.: cortesia, correção" />
          </Campo>
          <MensagemErro>{erro}</MensagemErro>
          <Botao type="submit" bloco carregando={salvando}>Salvar ajuste</Botao>
        </form>
      </Modal>
    </>
  );
}
