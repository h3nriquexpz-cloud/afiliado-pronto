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
