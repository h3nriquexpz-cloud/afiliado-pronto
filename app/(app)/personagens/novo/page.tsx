import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CabecalhoPagina } from "@/components/ui/card";
import { FormPersonagem } from "@/components/personagem/form-personagem";
import { env } from "@/lib/env";

export const metadata = { title: "Novo personagem" };

export default function NovoPersonagem() {
  return (
    <>
      <CabecalhoPagina
        titulo="Criar personagem"
        subtitulo="Ele aparece nos vídeos no seu lugar."
        voltar={
          <Link href="/personagens" className="inline-flex items-center gap-1 text-label text-texto-sec">
            <ArrowLeft className="h-4 w-4" /> Personagens
          </Link>
        }
      />
      <FormPersonagem custoImagem={env.creditosPorImagem} />
    </>
  );
}
