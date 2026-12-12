import { Plus, UserRound } from "lucide-react";
import { exigirUsuario } from "@/lib/supabase/server";
import { CabecalhoPagina, Card, Secao, Vazio } from "@/components/ui/card";
import { BotaoLink } from "@/components/ui/botao";
import { Etiqueta } from "@/components/ui/etiquetas";
import { AcoesPersonagem } from "@/components/personagem/acoes-personagem";
import { urlsAssinadas } from "@/lib/storage";
import type { Personagem } from "@/types";

export const metadata = { title: "Meus personagens" };

function Cartao({ p, url }: { p: Personagem; url: string | null }) {
  return (
    <Card className="p-2 space-y-2">
      <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-primaria-suave grid place-items-center">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={p.nome} className="h-full w-full object-cover" />
        ) : (
          <UserRound className="h-12 w-12 text-primaria/50" />
        )}
        {p.padrao && <Etiqueta cor="acao" className="absolute top-2 left-2 bg-acao text-white">Padrão</Etiqueta>}
        {!p.aprovado && <Etiqueta cor="alerta" className="absolute bottom-2 left-2">Sem imagem aprovada</Etiqueta>}
      </div>
      <p className="font-semibold px-1 truncate">{p.nome}</p>
      <AcoesPersonagem id={p.id} padrao={p.padrao} ativo={p.ativo} />
    </Card>
  );
}

export default async function Personagens() {
  const { supabase } = await exigirUsuario();
  const { data } = await supabase.from("personagens").select("*").order("padrao", { ascending: false }).order("criado_em", { ascending: false });
  const lista = (data ?? []) as Personagem[];
  const assinar = await urlsAssinadas(lista.map((p) => p.imagem_base_url));
  const ativos = lista.filter((p) => p.ativo);
  const arquivados = lista.filter((p) => !p.ativo);

  return (
    <>
      <CabecalhoPagina titulo="Meus personagens" subtitulo="Quem aparece nos seus vídeos." />
      <BotaoLink href="/personagens/novo" tamanho="lg" bloco>
        <Plus className="h-5 w-5" /> Novo personagem
      </BotaoLink>
      {ativos.length ? (
        <div className="grid grid-cols-2 gap-3">
          {ativos.map((p) => (
            <Cartao key={p.id} p={p} url={assinar(p.imagem_base_url)} />
          ))}
        </div>
      ) : (
        <Vazio icone={<UserRound className="h-6 w-6" />} titulo="Nenhum personagem ainda" texto="Crie um personagem em 3 passos: quem é, aparência e imagem." />
      )}
      {arquivados.length > 0 && (
        <Secao titulo="Arquivados">
          <div className="grid grid-cols-2 gap-3 opacity-70">
            {arquivados.map((p) => (
              <Cartao key={p.id} p={p} url={assinar(p.imagem_base_url)} />
            ))}
          </div>
        </Secao>
      )}
    </>
  );
}
