import "server-only";
import { criarClienteAdmin } from "@/lib/supabase/server";
import { calcularRisco, calcularTendencia, textoRisco, HORAS_PROMO } from "@/lib/produtos";
import { movimentarCreditos, avisarSeCreditosBaixos } from "@/lib/creditos";
import type { Produto, TipoAlerta } from "@/types";

const DIA = 864e5;

type Admin = ReturnType<typeof criarClienteAdmin>;

async function jaAlertado(admin: Admin, userId: string, tipo: TipoAlerta, produtoId: string | null, dias: number) {
  let q = admin
    .from("alertas")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("tipo", tipo)
    .gte("criado_em", new Date(Date.now() - dias * DIA).toISOString());
  if (produtoId) q = q.eq("produto_id", produtoId);
  const { count } = await q;
  return (count ?? 0) > 0;
}

async function favoritadoPor(admin: Admin, produtoId: string): Promise<string[]> {
  const { data } = await admin.from("produtos_favoritos").select("user_id").eq("produto_id", produtoId);
  return (data ?? []).map((f) => f.user_id);
}

async function vendidosEm(admin: Admin, produtoId: string, antesDe: Date) {
  const { data } = await admin
    .from("produtos_historico")
    .select("vendidos")
    .eq("produto_id", produtoId)
    .lte("registrado_em", antesDe.toISOString())
    .order("registrado_em", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data?.vendidos ?? null;
}

/** Req. 33: tarefa diária. Recalcula tendência/risco e cria os alertas. */
export async function rodarTarefaDiaria() {
  const admin = criarClienteAdmin();
  const agora = new Date();
  const resumo = { produtos: 0, emAlta: 0, promo: 0, sugestoes: 0, renovacoes: 0 };

  const { data: produtos } = await admin.from("produtos").select("*").eq("status", "ativo");

  for (const p of (produtos ?? []) as Produto[]) {
    resumo.produtos++;
    const [ha7, ha14] = await Promise.all([
      vendidosEm(admin, p.id, new Date(agora.getTime() - 7 * DIA)),
      vendidosEm(admin, p.id, new Date(agora.getTime() - 14 * DIA)),
    ]);
    // sem histórico suficiente mantém a tendência informada pelo admin/usuário
    const tendencia = ha7 == null ? p.tendencia ?? "estavel" : calcularTendencia(p.vendidos, ha7, ha14);
    const risco = textoRisco(calcularRisco(p, agora));

    if (tendencia !== p.tendencia || risco !== p.alerta_risco) {
      await admin.from("produtos").update({ tendencia, alerta_risco: risco }).eq("id", p.id);
    }

    const fas = await favoritadoPor(admin, p.id);
    if (!fas.length) continue;

    // Req. 30: produto favorito começou a subir
    if (tendencia === "subindo" && p.tendencia !== "subindo") {
      for (const uid of fas) {
        if (await jaAlertado(admin, uid, "produto_em_alta", p.id, 7)) continue;
        await admin.from("alertas").insert({
          user_id: uid, tipo: "produto_em_alta", produto_id: p.id,
          mensagem: `"${p.nome}" começou a vender mais esta semana. Bom momento para criar um vídeo!`,
        });
        resumo.emAlta++;
      }
    }

    // Req. 31: promoção de favorito acabando
    if (p.promo_fim) {
      const horas = (new Date(p.promo_fim).getTime() - agora.getTime()) / 36e5;
      if (horas > 0 && horas <= HORAS_PROMO) {
        for (const uid of fas) {
          if (await jaAlertado(admin, uid, "promo_acabando", p.id, 3)) continue;
          await admin.from("alertas").insert({
            user_id: uid, tipo: "promo_acabando", produto_id: p.id,
            mensagem: `A promoção de "${p.nome}" acaba em ${Math.ceil(horas)}h.`,
          });
          resumo.promo++;
        }
      }
    }
  }

  // Req. 34: sugestão semanal "3 produtos do momento para você"
  const { data: assinantes } = await admin.from("profiles").select("id").eq("sugestao_semanal", true);
  if (assinantes?.length) {
    const { data: top } = await admin
      .from("produtos")
      .select("id, nome, tendencia, vendidos, nota")
      .eq("publico", true)
      .eq("status", "ativo")
      .gte("nota", 4.3)
      .order("vendidos", { ascending: false, nullsFirst: false })
      .limit(20);
    const ordenados = (top ?? []).sort((a, b) => Number(b.tendencia === "subindo") - Number(a.tendencia === "subindo")).slice(0, 3);
    if (ordenados.length) {
      for (const u of assinantes) {
        if (await jaAlertado(admin, u.id, "sugestao_semanal", null, 6.5)) continue;
        await admin.from("alertas").insert({
          user_id: u.id, tipo: "sugestao_semanal", produto_id: ordenados[0].id,
          mensagem: `3 produtos do momento para você: ${ordenados.map((p) => p.nome).join(" · ")}`,
        });
        resumo.sugestoes++;
      }
    }
  }

  // Renovação mensal: plano gratuito recebe créditos; plano pago vencido volta para o gratuito
  const { data: gratis } = await admin.from("planos").select("*").eq("ativo", true).eq("preco_centavos", 0).order("criado_em").limit(1).maybeSingle();
  const { data: vencidos } = await admin
    .from("profiles")
    .select("id, plano_id, creditos, planos(preco_centavos)")
    .lte("plano_renova_em", agora.toISOString());
  for (const v of vencidos ?? []) {
    const proxima = new Date(agora);
    proxima.setMonth(proxima.getMonth() + 1);
    const planoAtual = v.planos as unknown as { preco_centavos: number } | null;
    if (planoAtual && planoAtual.preco_centavos > 0) {
      await admin.from("profiles").update({ plano_id: gratis?.id ?? null, plano_renova_em: proxima.toISOString() }).eq("id", v.id);
    } else {
      await admin.from("profiles").update({ plano_renova_em: proxima.toISOString() }).eq("id", v.id);
    }
    if (gratis && gratis.creditos_mensais > 0) {
      await movimentarCreditos({ userId: v.id, tipo: "mensalidade", quantidade: gratis.creditos_mensais, descricao: `Créditos mensais do plano ${gratis.nome}` });
    }
    resumo.renovacoes++;
  }

  // Req. 32: créditos baixos
  const { data: baixos } = await admin.from("profiles").select("id, creditos").lt("creditos", 20);
  for (const b of baixos ?? []) await avisarSeCreditosBaixos(b.id, b.creditos);

  return resumo;
}
