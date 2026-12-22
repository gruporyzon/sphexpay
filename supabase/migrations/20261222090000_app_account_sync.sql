-- Liga o site e o app do iPhone na mesma conta: idioma, foto de perfil e apresentação.
-- Uma linha por conta; cada conta só vê e muda a própria. Nenhum dado financeiro passa por aqui.
-- As colunas *_at guardam a hora da mudança (ms) para cada aparelho saber o que é mais novo.
create table if not exists public.app_account_sync (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  locale text check (locale in ('pt-BR','en-US','es-ES')),
  locale_at bigint not null default 0,
  avatar text,
  avatar_at bigint not null default 0,
  -- Apresentação: ajustes e a semente de onde os dois lados calculam as mesmas vendas simuladas. Nenhuma venda é gravada.
  stage jsonb,
  stage_at bigint not null default 0,
  -- Muda quando os cartões (app_wallet_cards) mudam, para o outro aparelho buscar de novo.
  cards_at bigint not null default 0,
  updated_at timestamptz not null default now(),
  constraint app_account_sync_avatar check (avatar is null or (length(avatar) <= 400000 and avatar ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+=*$')),
  constraint app_account_sync_stage check (stage is null or (jsonb_typeof(stage) = 'object' and octet_length(stage::text) <= 200000))
);

alter table public.app_account_sync enable row level security;
revoke all on public.app_account_sync from anon, authenticated;
grant select, insert, update, delete on public.app_account_sync to authenticated;

create policy app_account_sync_ver on public.app_account_sync for select to authenticated
  using (user_id = (select auth.uid()));
create policy app_account_sync_criar on public.app_account_sync for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy app_account_sync_mudar on public.app_account_sync for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy app_account_sync_apagar on public.app_account_sync for delete to authenticated
  using (user_id = (select auth.uid()));

-- Aviso na hora para o outro aparelho. O RLS acima vale também aqui.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'app_account_sync') then
    execute 'alter publication supabase_realtime add table public.app_account_sync';
  end if;
end $$;
