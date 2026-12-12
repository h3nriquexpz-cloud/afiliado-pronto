import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { exigirUsuario } from "@/lib/supabase/server";
import { CabecalhoPagina } from "@/components/ui/card";
import { FormPersonagem } from "@/components/personagem/form-personagem";
import { urlsAssinadas } from "@/lib/storage";
import { env } from "@/lib/env";
import type { Personagem } from "@/types";

export const metadata = { title: "Editar personagem" };

export default async function EditarPersonagem({ params }: { params: { id: string } }) {
  const { supabase } = await exigirUsuario();
  const { data } = await supabase.from("personagens").select("*").eq("id", params.id).single();
  if (!data) notFound();
  const p = data as Personagem;
  const versoes = [...p.imagens_versoes].reverse();
  const assinar = await urlsAssinadas(versoes);

  return (
    <>
      <CabecalhoPagina
        titulo={`Editar ${p.nome}`}
        voltar={
          <Link href="/personagens" className="inline-flex items-center gap-1 text-label text-texto-sec">
            <ArrowLeft className="h-4 w-4" /> Personagens
          </Link>
        }
      />
      <FormPersonagem
        custoImagem={env.creditosPorImagem}
        inicial={{ ...p, versoes: versoes.map((c) => ({ caminho: c, url: assinar(c) })) }}
      />
    </>
  );
}
