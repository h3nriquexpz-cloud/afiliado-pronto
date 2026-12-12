-- Seed: 1 plano gratuito, 2 pagos, 1 admin, 10 produtos de exemplo, 1 personagem de exemplo.
-- TROQUE a senha do admin depois do primeiro login.

insert into planos (id, nome, descricao, preco_centavos, creditos_mensais, criado_em) values
  ('00000000-0000-0000-0000-000000000001', 'Grátis',  'Para testar: até 1 vídeo curto por mês', 0, 40, now() - interval '3 day'),
  ('00000000-0000-0000-0000-000000000002', 'Básico',  'Cerca de 10 vídeos por mês',          4990, 400, now() - interval '2 day'),
  ('00000000-0000-0000-0000-000000000003', 'Pro',     'Cerca de 25 vídeos por mês',          9990, 1000, now() - interval '1 day');

-- Usuário admin (o trigger cria o profile)
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
) values (
  '00000000-0000-0000-0000-000000000000',
  '10000000-0000-0000-0000-000000000001',
  'authenticated', 'authenticated',
  'admin@afiliadopronto.com.br',
  crypt('Admin@123456', gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}',
  '{"nome":"Administrador"}',
  now(), now(), '', '', '', ''
);

insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (
  gen_random_uuid(),
  '10000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000001',
  '{"sub":"10000000-0000-0000-0000-000000000001","email":"admin@afiliadopronto.com.br","email_verified":true}',
  'email', now(), now(), now()
);

update profiles set papel = 'admin', plano_id = '00000000-0000-0000-0000-000000000003', creditos = 1000
 where id = '10000000-0000-0000-0000-000000000001';

insert into movimentos_creditos (user_id, tipo, quantidade, descricao)
values ('10000000-0000-0000-0000-000000000001', 'ajuste', 960, 'Saldo inicial do admin (seed)');

-- 10 produtos de exemplo na curadoria pública
insert into produtos (criado_por, publico, nome, categoria, preco_centavos, comissao_percent, vendidos, nota, avaliacoes, tendencia, promo_fim, link_url) values
  ('10000000-0000-0000-0000-000000000001', true, 'Mop giratório com balde 360°',            'Casa',        8990, 12.00, 15400, 4.7, 3210, 'subindo', now() + interval '5 day',  'https://exemplo.com/mop'),
  ('10000000-0000-0000-0000-000000000001', true, 'Organizador de geladeira (kit 6 peças)',   'Casa',        4590, 15.00,  8200, 4.6, 1890, 'subindo', null,                      'https://exemplo.com/organizador'),
  ('10000000-0000-0000-0000-000000000001', true, 'Garrafa térmica 1L aço inox',             'Cozinha',     6990, 10.00, 21000, 4.8, 5400, 'estavel', null,                      'https://exemplo.com/garrafa'),
  ('10000000-0000-0000-0000-000000000001', true, 'Mini liquidificador portátil USB',        'Cozinha',     5990, 18.00,  4300, 4.1,  620, 'caindo',  now() + interval '20 hour','https://exemplo.com/mini-liquidificador'),
  ('10000000-0000-0000-0000-000000000001', true, 'Escova secadora 3 em 1',                  'Beleza',     12990, 14.00,  9800, 4.5, 2750, 'subindo', now() + interval '36 hour','https://exemplo.com/escova'),
  ('10000000-0000-0000-0000-000000000001', true, 'Kit 12 pincéis de maquiagem',             'Beleza',      3990, 20.00,  6100, 4.4, 1320, 'estavel', null,                      'https://exemplo.com/pinceis'),
  ('10000000-0000-0000-0000-000000000001', true, 'Fone bluetooth com cancelamento de ruído','Eletrônicos',15990,  8.00, 12500, 4.3, 4100, 'estavel', null,                      'https://exemplo.com/fone'),
  ('10000000-0000-0000-0000-000000000001', true, 'Luminária LED de mesa recarregável',      'Eletrônicos', 7490, 12.50,   900, 4.6,   38, 'subindo', null,                      'https://exemplo.com/luminaria'),
  ('10000000-0000-0000-0000-000000000001', true, 'Legging fitness cintura alta',            'Moda',        5490, 16.00, 18700, 4.6, 6900, 'subindo', null,                      'https://exemplo.com/legging'),
  ('10000000-0000-0000-0000-000000000001', true, 'Tapete pet higiênico lavável',            'Pet',         4990, 13.00,  3500, 4.2,  410, 'caindo',  null,                      'https://exemplo.com/tapete-pet');

-- 1 personagem de exemplo (do admin)
insert into personagens (user_id, nome, descricao, prompt_imagem, cenario, estilo_voz, idioma, padrao, aprovado) values (
  '10000000-0000-0000-0000-000000000001',
  'Bia da Casa',
  'Amiga que dá dica de casa: simpática, prática, fala como quem conta um achado para a vizinha.',
  'Mulher brasileira de 30 anos, cabelo castanho preso, camiseta lisa verde-água, sorriso simpático, olhando para a câmera, luz natural, foto vertical realista',
  'Cozinha clara e organizada, bancada de madeira, plantas ao fundo',
  'Feminina, animada e acolhedora, ritmo natural, sotaque paulista leve',
  'pt-BR', true, true
);
