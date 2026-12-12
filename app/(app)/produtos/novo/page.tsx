"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CabecalhoPagina, Card } from "@/components/ui/card";
import { FormProduto } from "@/components/produto/form-produto";
import { criarProdutoManual } from "@/app/actions/produtos";

export default function NovoProduto() {
  const router = useRouter();
  return (
    <>
      <CabecalhoPagina
        titulo="Cadastrar produto"
        subtitulo="Preencha com os dados reais da página do produto."
        voltar={
          <Link href="/produtos" className="inline-flex items-center gap-1 text-label text-texto-sec">
            <ArrowLeft className="h-4 w-4" /> Produtos
          </Link>
        }
      />
      <Card className="p-4">
        <FormProduto
          acao={criarProdutoManual}
          aoSalvar={() => {
            router.push("/produtos?escopo=meus");
            router.refresh();
          }}
        />
      </Card>
    </>
  );
}
