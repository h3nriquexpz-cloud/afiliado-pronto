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
