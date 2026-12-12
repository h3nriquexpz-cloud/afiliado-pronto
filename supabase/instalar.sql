-- ============================================================================
-- INSTALAÇÃO COMPLETA DO BANCO (Supabase → SQL Editor → New query → cole tudo → Run)
-- Gerado a partir de supabase/migrations/*.sql + supabase/producao.sql.
-- Rode UMA vez, num projeto Supabase novo.
-- ============================================================================

-- >>> supabase/migrations/20260101000001_schema.sql
-- Esquema base (Item 1 da documentação, sem alterações)
create extension if not exists "pgcrypto";

-- Planos de assinatura
create table planos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  preco_centavos int not null default 0,
  creditos_mensais int not null default 0,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

-- Perfil do usuário (1 para 1 com auth.users)
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text,
  papel text not null default 'cliente' check (papel in ('admin','cliente')),
  plano_id uuid references planos(id),
  creditos int not null default 0,
  criado_em timestamptz not null default now()
);

-- Personagens virtuais criados pelo usuário
create table personagens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  nome text not null,
  descricao text,
  prompt_imagem text,
  imagem_base_url text,
  cenario text,
  estilo_voz text,
  idioma text not null default 'pt-BR',
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

-- Produtos (curadoria pública do admin + produtos privados do usuário)
create table produtos (
  id uuid primary key default gen_random_uuid(),
  criado_por uuid references profiles(id) on delete set null,
  publico boolean not null default false,
  nome text not null,
  foto_url text,
  link_url text,
  categoria text,
  preco_centavos int,
  comissao_percent numeric(5,2),
  comissao_estimada_centavos int generated always as
    (round(preco_centavos * comissao_percent / 100)::int) stored,
  vendidos int,
  nota numeric(2,1),
  avaliacoes int,
  tendencia text check (tendencia in ('subindo','estavel','caindo')),
  alerta_risco text,
  promo_fim timestamptz,
  status text not null default 'ativo' check (status in ('ativo','arquivado')),
  atualizado_em timestamptz not null default now(),
  criado_em timestamptz not null default now()
);
create index on produtos (publico, status, categoria);

-- Importação de produto por print de tela ou link (IA lê a imagem)
create table importacoes_produto (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  imagem_url text,
  link_url text,
  dados_extraidos jsonb,
  produto_id uuid references produtos(id) on delete set null,
  status text not null default 'pendente' check (status in ('pendente','extraido','confirmado','erro')),
  criado_em timestamptz not null default now()
);

create table produtos_favoritos (
  user_id uuid not null references profiles(id) on delete cascade,
  produto_id uuid not null references produtos(id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (user_id, produto_id)
);

-- Projeto de vídeo = 1 produto + 1 personagem, com várias cenas
create table projetos_video (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  personagem_id uuid not null references personagens(id),
  produto_id uuid not null references produtos(id),
  titulo text,
  status text not null default 'rascunho'
    check (status in ('rascunho','roteiro_pronto','gerando','pronto','erro')),
  roteiro jsonb,
  legenda text,
  hashtags text,
  rotulo_ia boolean not null default true,
  custo_creditos int not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index on projetos_video (user_id, status);

create table cenas_video (
  id uuid primary key default gen_random_uuid(),
  projeto_id uuid not null references projetos_video(id) on delete cascade,
  ordem int not null,
  fala text,
  prompt_visual text,
  duracao_seg int not null default 8,
  status text not null default 'pendente'
    check (status in ('pendente','gerando','pronta','erro')),
  video_url text,
  provedor_job_id text,
  custo_creditos int not null default 0,
  criado_em timestamptz not null default now(),
  unique (projeto_id, ordem)
);

create table videos_favoritos (
  user_id uuid not null references profiles(id) on delete cascade,
  projeto_id uuid not null references projetos_video(id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (user_id, projeto_id)
);

create table alertas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  tipo text not null check (tipo in ('produto_em_alta','promo_acabando','video_pronto','creditos_baixos')),
  produto_id uuid references produtos(id) on delete cascade,
  projeto_id uuid references projetos_video(id) on delete cascade,
  mensagem text not null,
  lido boolean not null default false,
  criado_em timestamptz not null default now()
);
create index on alertas (user_id, lido);

create table movimentos_creditos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  tipo text not null check (tipo in ('compra','mensalidade','uso','estorno','ajuste')),
  quantidade int not null,
  projeto_id uuid references projetos_video(id) on delete set null,
  descricao text,
  criado_em timestamptz not null default now()
);

create table pagamentos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  provedor text not null,
  referencia_externa text,
  valor_centavos int not null,
  status text not null default 'pendente' check (status in ('pendente','pago','falhou','estornado')),
  criado_em timestamptz not null default now()
);

-- >>> supabase/migrations/20260101000002_extensoes.sql
-- Complementos necessários para os requisitos funcionais (Item 2)

-- Req. 7: personagem padrão
alter table personagens add column padrao boolean not null default false;
create unique index personagens_um_padrao on personagens (user_id) where padrao;

-- Req. 5: versões de imagem geradas até o usuário aprovar
alter table personagens add column imagens_versoes text[] not null default '{}';
alter table personagens add column aprovado boolean not null default false;

-- Req. 34: sugestão semanal "3 produtos do momento"
alter table profiles add column sugestao_semanal boolean not null default false;
alter table profiles add column email text;

alter table alertas drop constraint alertas_tipo_check;
alter table alertas add constraint alertas_tipo_check check (tipo in
  ('produto_em_alta','promo_acabando','video_pronto','creditos_baixos','sugestao_semanal'));

-- Req. 29: reaproveitar roteiro de um vídeo favorito
alter table projetos_video add column roteiro_origem_id uuid references projetos_video(id) on delete set null;

-- Req. 39: custo real de geração (para margem no admin)
alter table cenas_video add column custo_provedor_centavos int not null default 0;

-- Req. 37: detalhes do pagamento (o que foi comprado)
alter table pagamentos add column tipo text not null default 'creditos' check (tipo in ('creditos','plano'));
alter table pagamentos add column plano_id uuid references planos(id);
alter table pagamentos add column creditos int not null default 0;
alter table pagamentos add column processado_em timestamptz;
create unique index pagamentos_ref_unica on pagamentos (provedor, referencia_externa) where referencia_externa is not null;

alter table planos add column descricao text;
alter table profiles add column plano_renova_em timestamptz;

-- Req. 30/33: histórico de vendas para calcular tendência
create table produtos_historico (
  id bigint generated always as identity primary key,
  produto_id uuid not null references produtos(id) on delete cascade,
  vendidos int,
  registrado_em timestamptz not null default now()
);
create index on produtos_historico (produto_id, registrado_em desc);

create or replace function registrar_historico_produto() returns trigger
language plpgsql as $$
begin
  if (tg_op = 'INSERT' or new.vendidos is distinct from old.vendidos) and new.vendidos is not null then
    insert into produtos_historico (produto_id, vendidos) values (new.id, new.vendidos);
  end if;
  return null;
end $$;

create trigger produtos_historico_trg after insert or update on produtos
  for each row execute function registrar_historico_produto();

create or replace function tocar_atualizado_em() returns trigger
language plpgsql as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

create trigger produtos_atualizado_trg before update on produtos
  for each row execute function tocar_atualizado_em();
create trigger projetos_atualizado_trg before update on projetos_video
  for each row execute function tocar_atualizado_em();

-- Bloco do roteiro em cada cena (gancho, demonstração, ...)
alter table cenas_video add column bloco text;

-- >>> supabase/migrations/20260101000003_rls_funcoes.sql
-- =====================================================================
-- Funções auxiliares
-- =====================================================================
create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and papel = 'admin');
$$;

-- Perfil criado automaticamente no cadastro, já com o plano gratuito
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_plano planos%rowtype;
begin
  select * into v_plano from planos
   where ativo and preco_centavos = 0 order by criado_em limit 1;

  insert into profiles (id, nome, email, plano_id, creditos, plano_renova_em)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nome', split_part(new.email, '@', 1)),
    new.email,
    v_plano.id,
    coalesce(v_plano.creditos_mensais, 0),
    now() + interval '1 month'
  );

  if coalesce(v_plano.creditos_mensais, 0) > 0 then
    insert into movimentos_creditos (user_id, tipo, quantidade, descricao)
    values (new.id, 'mensalidade', v_plano.creditos_mensais, 'Créditos de boas-vindas do plano ' || v_plano.nome);
  end if;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- Única porta de alteração de saldo: transação com lock da linha do perfil.
-- quantidade positiva = entrada, negativa = saída. Só o service role executa.
create or replace function aplicar_movimento_credito(
  p_user_id uuid,
  p_tipo text,
  p_quantidade int,
  p_projeto_id uuid default null,
  p_descricao text default null
) returns int
language plpgsql security definer set search_path = public as $$
declare
  v_saldo int;
begin
  select creditos into v_saldo from profiles where id = p_user_id for update;
  if not found then
    raise exception 'perfil_inexistente';
  end if;
  if v_saldo + p_quantidade < 0 then
    raise exception 'saldo_insuficiente' using errcode = 'P0001';
  end if;

  update profiles set creditos = creditos + p_quantidade where id = p_user_id
  returning creditos into v_saldo;

  insert into movimentos_creditos (user_id, tipo, quantidade, projeto_id, descricao)
  values (p_user_id, p_tipo, p_quantidade, p_projeto_id, p_descricao);

  return v_saldo;
end $$;

revoke all on function aplicar_movimento_credito(uuid, text, int, uuid, text) from public, anon, authenticated;
grant execute on function aplicar_movimento_credito(uuid, text, int, uuid, text) to service_role;

-- =====================================================================
-- RLS
-- =====================================================================
alter table planos enable row level security;
alter table profiles enable row level security;
alter table personagens enable row level security;
alter table produtos enable row level security;
alter table importacoes_produto enable row level security;
alter table produtos_favoritos enable row level security;
alter table projetos_video enable row level security;
alter table cenas_video enable row level security;
alter table videos_favoritos enable row level security;
alter table alertas enable row level security;
alter table movimentos_creditos enable row level security;
alter table pagamentos enable row level security;
alter table produtos_historico enable row level security;

-- planos: leitura para autenticados, escrita só admin
create policy planos_select on planos for select to authenticated using (true);
create policy planos_admin on planos for all to authenticated using (is_admin()) with check (is_admin());

-- profiles: cada um lê o seu (admin lê todos). O cliente só altera nome e preferência.
create policy profiles_select on profiles for select to authenticated
  using (id = auth.uid() or is_admin());
create policy profiles_update on profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
revoke update on profiles from authenticated, anon;
grant update (nome, sugestao_semanal) on profiles to authenticated;

-- tabelas com user_id: dono lê e escreve as próprias linhas
create policy personagens_dono on personagens for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy importacoes_dono on importacoes_produto for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy prod_fav_dono on produtos_favoritos for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy projetos_dono on projetos_video for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy video_fav_dono on videos_favoritos for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy alertas_dono on alertas for select to authenticated using (user_id = auth.uid());
create policy alertas_marcar_lido on alertas for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy alertas_apagar on alertas for delete to authenticated using (user_id = auth.uid());

-- cenas: via projeto do próprio usuário
create policy cenas_dono on cenas_video for all to authenticated
  using (exists (select 1 from projetos_video p where p.id = projeto_id and p.user_id = auth.uid()))
  with check (exists (select 1 from projetos_video p where p.id = projeto_id and p.user_id = auth.uid()));
-- status, url, job e custo das cenas só o servidor muda
revoke insert, update on cenas_video from authenticated, anon;
grant insert (projeto_id, ordem, bloco, fala, prompt_visual, duracao_seg) on cenas_video to authenticated;
grant update (fala, prompt_visual) on cenas_video to authenticated;
revoke insert, update on projetos_video from authenticated, anon;
grant insert (user_id, personagem_id, produto_id, titulo, status, roteiro, legenda, hashtags, rotulo_ia, roteiro_origem_id)
  on projetos_video to authenticated;
grant update (titulo, legenda, hashtags, roteiro, rotulo_ia) on projetos_video to authenticated;

-- produtos: públicos ativos + os próprios; só admin publica
create policy produtos_select on produtos for select to authenticated
  using ((publico and status = 'ativo') or criado_por = auth.uid() or is_admin());
create policy produtos_insert on produtos for insert to authenticated
  with check (criado_por = auth.uid() and (publico = false or is_admin()));
create policy produtos_update on produtos for update to authenticated
  using (is_admin() or (criado_por = auth.uid() and publico = false))
  with check (is_admin() or (criado_por = auth.uid() and publico = false));
create policy produtos_delete on produtos for delete to authenticated
  using (is_admin() or (criado_por = auth.uid() and publico = false));

create policy historico_select on produtos_historico for select to authenticated using (true);

-- extrato e pagamentos: usuário só lê, escrita apenas pelo service role
create policy movimentos_select on movimentos_creditos for select to authenticated
  using (user_id = auth.uid() or is_admin());
create policy pagamentos_select on pagamentos for select to authenticated
  using (user_id = auth.uid() or is_admin());

-- =====================================================================
-- Storage: bucket privado "midia" (URLs assinadas). Pasta = id do usuário.
-- =====================================================================
insert into storage.buckets (id, name, public) values ('midia', 'midia', false)
on conflict (id) do nothing;

create policy midia_select on storage.objects for select to authenticated
  using (bucket_id = 'midia' and (storage.foldername(name))[1] = auth.uid()::text);
create policy midia_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'midia' and (storage.foldername(name))[1] = auth.uid()::text);
create policy midia_delete on storage.objects for delete to authenticated
  using (bucket_id = 'midia' and (storage.foldername(name))[1] = auth.uid()::text);

-- =====================================================================
-- Realtime: tela atualiza sozinha
-- =====================================================================
alter publication supabase_realtime add table cenas_video, projetos_video, profiles, alertas;

-- >>> supabase/migrations/20260101000004_correcao_historico.sql
-- O histórico de vendidos é gravado por trigger quando o usuário cadastra ou edita
-- um produto. A tabela produtos_historico só permite leitura ao cliente (RLS),
-- então a função do trigger roda com os direitos do dono para conseguir gravar.
create or replace function registrar_historico_produto() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (tg_op = 'INSERT' or new.vendidos is distinct from old.vendidos) and new.vendidos is not null then
    insert into produtos_historico (produto_id, vendidos) values (new.id, new.vendidos);
  end if;
  return null;
end $$;

revoke execute on function registrar_historico_produto() from public, anon, authenticated;

-- >>> supabase/producao.sql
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

