-- Durable per-device deduplication; visible exclusively to the service role.
create table if not exists public.ios_push_delivery_log (
 user_id uuid not null references auth.users(id) on delete cascade,
 token_hash text not null check (token_hash ~ '^[a-f0-9]{64}$'),
 event_id text not null,
 status text not null default 'sending' check (status in ('sending','delivered')),
 created_at timestamptz not null default now(),
 primary key (user_id,token_hash,event_id)
);
alter table public.ios_push_delivery_log enable row level security;
alter table public.ios_push_delivery_log force row level security;
revoke all on public.ios_push_delivery_log from public,anon,authenticated;
grant select,insert,update,delete on public.ios_push_delivery_log to service_role;
