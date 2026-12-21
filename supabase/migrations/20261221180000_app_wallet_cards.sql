-- Imagens dos cartões que a pessoa adiciona no app do iPhone. Uma linha por conta; cada conta só vê e muda a própria.
-- Só a arte: nenhum número de cartão, saldo ou dado de pagamento passa por aqui.
create table if not exists public.app_wallet_cards (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  cards jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  constraint app_wallet_cards_lista check (case when jsonb_typeof(cards) = 'array' then jsonb_array_length(cards) <= 8 else false end),
  constraint app_wallet_cards_tamanho check (octet_length(cards::text) <= 4000000)
);

alter table public.app_wallet_cards enable row level security;
revoke all on public.app_wallet_cards from anon, authenticated;
grant select, insert, update, delete on public.app_wallet_cards to authenticated;

create policy app_wallet_cards_ver on public.app_wallet_cards for select to authenticated
  using (user_id = (select auth.uid()));
create policy app_wallet_cards_criar on public.app_wallet_cards for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy app_wallet_cards_mudar on public.app_wallet_cards for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy app_wallet_cards_apagar on public.app_wallet_cards for delete to authenticated
  using (user_id = (select auth.uid()));
