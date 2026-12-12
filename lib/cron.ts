import "server-only";
import { env } from "@/lib/env";

/** Aceita "Authorization: Bearer <CRON_SECRET>" ou "?segredo=<CRON_SECRET>". */
export function cronAutorizado(req: Request) {
  if (!env.cronSecret) return false;
  const auth = req.headers.get("authorization");
  if (auth === `Bearer ${env.cronSecret}`) return true;
  return new URL(req.url).searchParams.get("segredo") === env.cronSecret;
}
