-- Dados iniciais para PRODUÇÃO (use no lugar do seed.sql, que tem dados de exemplo).
-- Rode no Supabase: SQL Editor → New query → cole tudo → Run.
-- Ajuste nomes, preços (em centavos) e créditos como quiser; depois dá para editar no painel admin.

insert into planos (nome, descricao, preco_centavos, creditos_mensais, criado_em) values
  ('Grátis', 'Para testar: até 1 vídeo curto por mês', 0,    40,   now() - interval '3 day'),
  ('Básico', 'Cerca de 10 vídeos por mês',           4990, 400,  now() - interval '2 day'),
  ('Pro',    'Cerca de 25 vídeos por mês',           9990, 1000, now() - interval '1 day');

-- O primeiro plano ativo com preço 0 é o plano de quem se cadastra.
-- Os créditos são definidos no cadastro, então crie os planos ANTES de criar a sua conta.

-- ---------------------------------------------------------------------------
-- Depois de criar a SUA conta pelo app (tela "Criar conta"), rode só isto,
-- trocando o email, para virar administrador:
--
--   update profiles set papel = 'admin' where email = 'seu-email@exemplo.com';
-- ---------------------------------------------------------------------------
