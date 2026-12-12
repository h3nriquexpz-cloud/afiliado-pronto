import "server-only";
import { paraCentavos } from "@/lib/format";
import { calcularRisco, textoRisco } from "@/lib/produtos";

function numeroOuNulo(v: FormDataEntryValue | null) {
  if (v == null || v === "") return null;
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

/** Lê os campos de produto de um formulário (cadastro manual, importação e admin). */
export function camposProduto(form: FormData) {
  const promo = String(form.get("promo_fim") ?? "");
  const dados = {
    nome: String(form.get("nome") ?? "").trim(),
    link_url: String(form.get("link_url") ?? "").trim() || null,
    categoria: String(form.get("categoria") ?? "").trim() || null,
    preco_centavos: paraCentavos(String(form.get("preco") ?? "")),
    comissao_percent: numeroOuNulo(form.get("comissao_percent")),
    vendidos: numeroOuNulo(form.get("vendidos")),
    nota: numeroOuNulo(form.get("nota")),
    avaliacoes: numeroOuNulo(form.get("avaliacoes")),
    promo_fim: promo ? new Date(promo).toISOString() : null,
  };
  return { ...dados, alerta_risco: textoRisco(calcularRisco(dados)) };
}

