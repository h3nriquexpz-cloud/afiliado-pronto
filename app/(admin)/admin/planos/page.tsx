import { exigirAdmin } from "@/lib/supabase/server";
import { Secao } from "@/components/ui/card";
import { FormPlano } from "@/components/admin/form-plano";
import type { Plano } from "@/types";

export const dynamic = "force-dynamic";

export default async function AdminPlanos() {
  const { supabase } = await exigirAdmin();
  const { data } = await supabase.from("planos").select("*").order("preco_centavos");
  return (
    <>
      <Secao titulo="Planos">
        <div className="grid md:grid-cols-2 gap-4">
          {((data ?? []) as Plano[]).map((p) => (
            <FormPlano key={p.id} plano={p} />
          ))}
        </div>
      </Secao>
      <Secao titulo="Criar plano">
        <div className="max-w-xl"><FormPlano /></div>
      </Secao>
      <p className="text-sm text-texto-sec">
        O plano gratuito é o primeiro plano ativo com preço zero: novos usuários entram nele e recebem os créditos mensais automaticamente.
      </p>
    </>
  );
}
