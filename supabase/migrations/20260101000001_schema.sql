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
