-- Tarefas agendadas pelo próprio Supabase (pg_cron + pg_net).
-- 1) Em Database → Extensions, ative "pg_cron" e "pg_net".
-- 2) Troque SEU-APP.com.br pelo endereço do app e TROQUE-PELO-CRON-SECRET pelo mesmo valor
--    da variável CRON_SECRET do EasyPanel.
-- 3) SQL Editor → New query → cole → Run.

-- A cada minuto: acompanha os vídeos em geração (o Veo não avisa quando termina)
select cron.schedule(
  'afiliado-videos',
  '* * * * *',
  $$ select net.http_get(
       url := 'https://SEU-APP.com.br/api/cron/videos',
       headers := jsonb_build_object('Authorization', 'Bearer TROQUE-PELO-CRON-SECRET'),
       timeout_milliseconds := 60000
     ); $$
);

-- Todo dia às 07:00 de Brasília (10:00 UTC): tendência, risco, alertas,
-- sugestão semanal e renovação dos créditos mensais
select cron.schedule(
  'afiliado-diario',
  '0 10 * * *',
  $$ select net.http_get(
       url := 'https://SEU-APP.com.br/api/cron/diario',
       headers := jsonb_build_object('Authorization', 'Bearer TROQUE-PELO-CRON-SECRET'),
       timeout_milliseconds := 120000
     ); $$
);

-- Conferir:   select jobname, schedule from cron.job;
-- Resultados: select status_code, created from net._http_response order by created desc limit 10;
-- Remover:    select cron.unschedule('afiliado-videos'); select cron.unschedule('afiliado-diario');
