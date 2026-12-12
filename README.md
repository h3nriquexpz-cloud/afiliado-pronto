# Afiliado Pronto

Plataforma web mobile-first para afiliados do TikTok Shop e donos de loja: o usuário cria um
personagem virtual de IA, escolhe um produto e o sistema gera o roteiro e os vídeos verticais
(cenas de 8s, 9:16) com o mesmo personagem. O usuário baixa e posta manualmente.

**Stack:** Next.js 14 (App Router) · Tailwind · Supabase (Auth, Postgres + RLS, Storage, Realtime) ·
Claude (roteiro, legenda, leitura de print) · Veo 3.1 / Imagen (vídeo e imagem) · Mercado Pago (Pix + cartão).

## Rodando localmente

```bash
npm install
cp .env.example .env.local          # preencha as chaves (veja abaixo)
npx supabase start                  # sobe Postgres/Auth/Storage/Realtime locais (precisa de Docker)
npx supabase db reset               # aplica migrations + seed
npm run dev                         # http://localhost:3000
```

`supabase start` mostra a `API URL`, a `anon key` e a `service_role key` para o `.env.local`.

**Login do admin (seed):** `admin@afiliadopronto.com.br` / `Admin@123456` — troque a senha depois.

### Sem chaves de API (modo desenvolvimento)

| Sem a chave | O que acontece |
|---|---|
| `ANTHROPIC_API_KEY` | Roteiro de exemplo montado só com os dados do produto; leitura de print vira preenchimento manual |
| `GOOGLE_API_KEY` | Provedor de vídeo **simulado** (vídeo de exemplo após ~15s) e imagem de personagem simulada |
| `MERCADOPAGO_ACCESS_TOKEN` | Em dev, a compra é confirmada na hora. Em produção, a compra fica bloqueada |

## Estrutura

```
app/
  (auth)/login, cadastro
  (app)/inicio, personagens, personagens/novo, personagens/[id], produtos, produtos/novo,
        produtos/importar, videos, videos/novo, videos/[id], favoritos, alertas, creditos, perfil
  (admin)/admin/usuarios, admin/produtos, admin/planos
  actions/            server actions (CRUD)
  api/                roteiro, ler-print, imagem do personagem, gerar/refazer/status/pacote,
                      checkout, webhooks (pagamento, vídeo), cron (diário, vídeos)
components/ ui/ personagem/ produto/ video/ layout/ admin/
lib/
  supabase/client.ts  cliente do navegador
  supabase/server.ts  cliente do servidor (sessão) e service role
  providers/video.ts  interface VideoProvider + Veo 3.1 + simulado
  providers/imagem.ts imagem base do personagem (Imagen)
  ai/roteiro.ts, ai/ler-produto.ts, ai/claude.ts
  creditos.ts         única porta para mexer no saldo (RPC transacional)
  geracao.ts          débito por cena, envio ao provedor, polling, conclusão, estorno
  alertas.ts          tarefa diária (tendência, risco, alertas, sugestão semanal, renovação)
  pagamentos/         Mercado Pago (Checkout Pro) e pacotes de créditos
supabase/
  migrations/         esquema (Item 1), complementos, RLS, funções, Storage, Realtime
  seed.sql            1 plano grátis + 2 pagos, admin, 10 produtos, 1 personagem
types/
```

> A documentação pedia `/lib/supabase.ts` único. Foi dividido em `client.ts` e `server.ts` porque o
> cliente do servidor usa `next/headers` e não pode ir para o bundle do navegador.

## Regras importantes já implementadas

- **Chaves só no servidor.** Claude, Google e Mercado Pago são chamados apenas em route handlers / server actions (`import "server-only"`).
- **Créditos só mudam no servidor**: função SQL `aplicar_movimento_credito` (lock da linha + validação de saldo + extrato na mesma transação), executável só pelo `service_role`. O cliente não tem permissão de `UPDATE` em `profiles.creditos`, nem de inserir cenas com status/custo, nem de mudar status de cena/projeto (grants por coluna).
- **Débito por cena e estorno**: cada cena debita ao ser enviada ao provedor; se o envio ou a geração falhar, os créditos daquela cena voltam (uma vez só, com trava otimista).
- **Geração assíncrona**: `provedor_job_id` salvo na cena; status atualizado por webhook (`/api/webhooks/video`) ou consulta periódica (`/api/cron/videos` e a própria tela de detalhe a cada 10s); a tela atualiza sozinha via Supabase Realtime.
- **Trocar provedor de vídeo**: implemente `VideoProvider` (`gerarCena`, `consultarJob`, `baixarVideo`) em `lib/providers/video.ts` e retorne-o em `obterProvedorVideo()`.
- **Roteiro honesto**: o prompt proíbe inventar benefícios, números e promessas, e alegações de saúde; usa só os dados do produto. Saída JSON estruturada validada com Zod.
- **Sem scraping**: produtos entram por curadoria do admin, cadastro manual ou print (o usuário confirma os campos antes de salvar).
- **Alertas de risco**: nota < 4,3, menos de 50 avaliações ou promoção acabando em < 48h.
- **Lembrete de IA** em toda tela de download e no `LEIA-ME.txt` do pacote.

## Colocar no ar para testar (Vercel + Supabase, grátis)

1. **Supabase**: crie um projeto; em *SQL Editor* rode `supabase/instalar.sql` (tudo de uma vez).
   Em *Authentication → Sign In / Providers → Email*, desligue *Confirm email* para testar sem confirmação.
2. **Vercel**: *Add New → Project* → importe este repositório do GitHub. Em *Environment Variables*:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`
   (as chaves de IA e pagamento são opcionais). *Deploy*.
3. Crie sua conta no site e, no SQL Editor: `update profiles set papel = 'admin' where email = 'seu-email';`

Observações: o plano Hobby da Vercel é para uso não comercial e roda a tarefa diária 1x por dia
(`vercel.json`). O acompanhamento dos vídeos funciona com a tela aberta; para acompanhar com a tela
fechada, rode `supabase/cron.sql`. `instalar.sql` é gerado juntando `migrations/*.sql` + `producao.sql`.

## Deploy no EasyPanel

1. **Supabase (nuvem)**: crie o projeto em supabase.com. No *SQL Editor*, rode **em ordem** os arquivos de
   `supabase/migrations/` (001, 002, 003) e depois `supabase/producao.sql` (planos).
   `seed.sql` é só para desenvolvimento (tem admin com senha conhecida e produtos de exemplo).
   Em *Authentication → URL Configuration*: *Site URL* = endereço do app; em *Redirect URLs* adicione `https://SEU-APP/auth/callback`.
2. **App**: no EasyPanel, *Create Service → App*, origem **GitHub** (este repositório, branch `main`), build por **Dockerfile**.
   - *Environment*: todas as variáveis do `.env.example`. As `NEXT_PUBLIC_*` são usadas no build;
     se o build parar com "a variável … não chegou ao build", cadastre-as também como *Build Args*.
   - *Domains*: aponte o domínio para a **porta 3000** (HTTPS automático).
3. **Admin**: crie sua conta pelo app e rode no SQL Editor
   `update profiles set papel = 'admin' where email = 'seu-email';`
4. **Tarefas agendadas**: ative `pg_cron` e `pg_net` (*Database → Extensions*), edite e rode `supabase/cron.sql`.
5. **Mercado Pago**: em *Suas integrações → Webhooks*, URL `https://SEU-APP/api/webhooks/pagamento`
   (evento *Pagamentos*); copie a *assinatura secreta* para `MERCADOPAGO_WEBHOOK_SECRET`.

## Planos e cobrança

- Créditos avulsos: pacotes em `lib/pagamentos/pacotes.ts`.
- Plano pago: cobrado mês a mês pelo Checkout Pro (Pix ou cartão) e libera os créditos do mês na confirmação.
  Ao vencer sem renovação, o usuário volta para o plano gratuito. Para cobrança recorrente automática no cartão,
  troque por *assinaturas* (preapproval) do Mercado Pago em `lib/pagamentos/mercadopago.ts`.
- Plano gratuito: primeiro plano ativo com preço 0; recebe os créditos mensais na renovação.
