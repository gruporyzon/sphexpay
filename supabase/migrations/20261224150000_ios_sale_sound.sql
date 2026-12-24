-- Toque de venda escolhido no app do iPhone, por aparelho. Só acrescenta: aparelho sem escolha segue com o som padrão.
alter table public.ios_push_devices
 add column if not exists sale_sound text check (sale_sound in ('iphone','sphex','gaviao','cofre','moeda','cristal','black')),
 add column if not exists high_sale_cents integer check (high_sale_cents between 100 and 100000000);

-- A pessoa só muda o próprio aparelho, já registrado na conta dela.
create or replace function public.set_ios_sound(p_token text,p_sound text,p_high_cents integer) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null then raise exception 'AUTH_REQUIRED';end if;
 update public.ios_push_devices set sale_sound=p_sound,high_sale_cents=p_high_cents where token=lower(p_token) and user_id=auth.uid();
end $$;
revoke all on function public.set_ios_sound(text,text,integer) from public,anon;
grant execute on function public.set_ios_sound(text,text,integer) to authenticated;
