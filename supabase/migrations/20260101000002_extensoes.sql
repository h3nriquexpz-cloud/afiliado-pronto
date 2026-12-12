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
