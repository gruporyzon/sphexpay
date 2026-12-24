-- Modo foco do app do iPhone, por aparelho: entre as duas horas (UTC) a venda chega sem som. Só acrescenta; vazio = desligado.
alter table public.ios_push_devices
 add column if not exists quiet_from_utc smallint check (quiet_from_utc between 0 and 23),
 add column if not exists quiet_to_utc smallint check (quiet_to_utc between 0 and 23);

-- A pessoa só muda o próprio aparelho, já registrado na conta dela.
create or replace function public.set_ios_quiet(p_token text,p_from integer,p_to integer) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null then raise exception 'AUTH_REQUIRED';end if;
 update public.ios_push_devices set quiet_from_utc=p_from,quiet_to_utc=p_to where token=lower(p_token) and user_id=auth.uid();
end $$;
revoke all on function public.set_ios_quiet(text,integer,integer) from public,anon;
grant execute on function public.set_ios_quiet(text,integer,integer) to authenticated;
