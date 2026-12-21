-- Avisos do app do iPhone com o app fechado: guarda o endereço (token da Apple) de cada aparelho.
-- Só acrescenta: nenhuma tabela, coluna ou dado existente muda.
create table if not exists public.ios_push_devices (
 token text primary key check (token ~ '^[0-9a-f]{64,200}$'),
 user_id uuid not null references auth.users(id) on delete cascade,
 environment text not null default 'production' check (environment in ('production','sandbox')),
 created_at timestamptz not null default now(),
 last_seen_at timestamptz not null default now()
);
create index if not exists ios_push_devices_user on public.ios_push_devices(user_id);
alter table public.ios_push_devices enable row level security;
alter table public.ios_push_devices force row level security;
revoke all on public.ios_push_devices from public,anon,authenticated;
grant select on public.ios_push_devices to authenticated;
grant select,delete on public.ios_push_devices to service_role;
-- Cada vendedor só vê os próprios aparelhos; gravar e apagar só pelas funções abaixo.
drop policy if exists ios_push_devices_own_read on public.ios_push_devices;
create policy ios_push_devices_own_read on public.ios_push_devices for select to authenticated using (user_id=(select auth.uid()));
drop policy if exists ios_push_devices_service on public.ios_push_devices;
create policy ios_push_devices_service on public.ios_push_devices for all to service_role using (true) with check (true);

-- Um iPhone recebe avisos de uma conta só: quem entrou por último nele.
create or replace function public.register_ios_device(p_token text,p_environment text default 'production') returns void
language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
 insert into public.ios_push_devices(token,user_id,environment) values (lower(p_token),auth.uid(),p_environment)
 on conflict (token) do update set user_id=excluded.user_id,environment=excluded.environment,last_seen_at=now();
 delete from public.ios_push_devices where user_id=auth.uid() and token not in
  (select token from public.ios_push_devices where user_id=auth.uid() order by last_seen_at desc limit 10);
end $$;
create or replace function public.unregister_ios_device(p_token text) returns void
language sql security definer set search_path=public,pg_temp as $$
 delete from public.ios_push_devices where token=lower(p_token) and user_id=auth.uid()
$$;
revoke all on function public.register_ios_device(text,text) from public,anon;
revoke all on function public.unregister_ios_device(text) from public,anon;
grant execute on function public.register_ios_device(text,text) to authenticated;
grant execute on function public.unregister_ios_device(text) to authenticated;
