// Variáveis lidas apenas no servidor. Nunca importe este arquivo em componente "use client".
import "server-only";

function opcional(nome: string): string | undefined {
  const v = process.env[nome];
  return v && v.length > 0 ? v : undefined;
}

export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL!,
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY!,
  appUrl:
    opcional("NEXT_PUBLIC_APP_URL") ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined) ??
    "http://localhost:3000",

  anthropicKey: opcional("ANTHROPIC_API_KEY"),
  claudeModelo: process.env.CLAUDE_MODELO ?? "claude-opus-5-5",

  googleKey: opcional("GOOGLE_API_KEY"),
  veoModelo: process.env.VEO_MODELO ?? "veo-3.1-generate-preview",
  imagemModelo: process.env.IMAGEM_MODELO ?? "imagen-4.0-generate-001",
  // "veo" ou "simulado" (para desenvolver sem gastar)
  videoProvedor: process.env.VIDEO_PROVEDOR ?? (opcional("GOOGLE_API_KEY") ? "veo" : "simulado"),
  // custo real estimado do provedor por segundo de vídeo, em centavos (para margem no admin)
  custoProvedorCentavosPorSeg: Number(process.env.CUSTO_PROVEDOR_CENTAVOS_POR_SEG ?? 200),

  creditosPorCena: Number(process.env.CREDITOS_POR_CENA ?? 10),
  // receita média por crédito vendido, em centavos (para margem no admin)
  valorCreditoCentavos: Number(process.env.VALOR_CREDITO_CENTAVOS ?? 17),
  creditosPorImagem: Number(process.env.CREDITOS_POR_IMAGEM ?? 1),
  limiteCreditosBaixos: Number(process.env.LIMITE_CREDITOS_BAIXOS ?? 20),

  mercadoPagoToken: opcional("MERCADOPAGO_ACCESS_TOKEN"),
  mercadoPagoWebhookSecret: opcional("MERCADOPAGO_WEBHOOK_SECRET"),

  webhookVideoSecret: opcional("VIDEO_WEBHOOK_SECRET"),
  cronSecret: opcional("CRON_SECRET"),
};
