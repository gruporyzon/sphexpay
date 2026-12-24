-- Excluir a conta pelo app (exigência da App Store e direito da LGPD).
-- Aditiva: cria uma tabela de registro e uma função. Nada muda até alguém pedir a exclusão.
-- Sem nenhuma venda, cobrança ou repasse: apaga tudo, e o servidor apaga o login em seguida.
-- Com vendas: apaga os dados pessoais e tira os produtos do ar, mas guarda os registros de venda
-- e o cadastro fiscal pelo prazo legal (Política de Privacidade, item 7). O login é bloqueado.

create table if not exists public.account_closures (
 user_id uuid primary key,
 kept_records boolean not null,
 requested_at timestamptz not null default now(),
 completed_at timestamptz
);
comment on table public.account_closures is 'Contas excluídas a pedido. Sem nome nem e-mail; só o servidor lê.';
alter table public.account_closures enable row level security;
alter table public.account_closures force row level security;
revoke all on public.account_closures from anon,authenticated;
grant select,insert,update on public.account_closures to service_role;

create or replace function public.account_has_records(p_user uuid) returns boolean
language sql stable security definer set search_path=public,pg_temp as $$
 select exists(select 1 from public.payment_transactions where user_id=p_user)
  or exists(select 1 from public.stripe_checkout_orders where seller_id=p_user)
  or exists(select 1 from public.custom_charges where seller_id=p_user)
  or exists(select 1 from public.affiliate_commission_payments where merchant_id=p_user)
  or exists(select 1 from public.referral_payouts where referrer_id=p_user or paid_by=p_user);
$$;

create or replace function public.close_account(p_user uuid) returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare kept boolean; alvo text[]; t regclass;
begin
 if p_user is null then raise exception 'ACCOUNT_REQUIRED';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,7));
 kept:=public.account_has_records(p_user);
 insert into public.account_closures(user_id,kept_records) values(p_user,kept)
  on conflict(user_id) do update set kept_records=account_closures.kept_records or excluded.kept_records;

 -- dados pessoais e de uso: saem sempre
 foreach alvo slice 1 in array array[
  ['public.app_account_sync','user_id'],['public.app_wallet_cards','user_id'],['public.ios_push_delivery_log','user_id'],['public.ios_push_devices','user_id'],
  ['public.push_delivery_log','user_id'],['public.push_subscriptions','user_id'],['public.user_notifications','user_id'],['public.revenue_reminder_log','user_id'],
  ['public.revenue_reminder_settings','user_id'],['public.onboarding_responses','user_id'],['public.dashboard_scenarios','user_id'],['public.award_requests','user_id'],
  ['public.kyc_email_outbox','user_id'],['public.kyc_documents','user_id'],['public.webhook_deliveries','user_id'],['public.seller_webhooks','user_id'],
  ['public.product_tracking_integrations','seller_id'],['public.team_notifications','owner_id'],['public.team_members','owner_id'],['public.team_members','member_id'],
  ['public.social_reports','reporter_id'],['public.social_profiles','user_id'],['auth.mfa_factors','user_id'],['auth.sessions','user_id']]
 loop
  t:=to_regclass(alvo[1]);
  if t is not null and exists(select 1 from pg_attribute where attrelid=t and attname=alvo[2] and not attisdropped) then
   execute format('delete from %s where %I=$1',t,alvo[2]) using p_user;
  end if;
 end loop;

 if kept then
  -- fora do ar: o checkout público só abre produto ativo e não excluído
  update public.products set status='archived',deleted_at=coalesce(deleted_at,now()),support_email=null,producer_display_name=null where seller_id=p_user;
 else
  -- na ordem que as chaves entre checkout, oferta e produto permitem
  foreach alvo slice 1 in array array[['public.product_checkouts','seller_id'],['public.product_funnel_steps','seller_id'],['public.product_order_bumps','seller_id'],
   ['public.product_offers','seller_id'],['public.products','seller_id'],['public.kyc_profiles','user_id'],['public.stripe_account_requests','user_id']]
  loop
   t:=to_regclass(alvo[1]);
   if t is not null then execute format('delete from %s where %I=$1',t,alvo[2]) using p_user;end if;
  end loop;
 end if;
 return jsonb_build_object('kept',(select kept_records from public.account_closures where user_id=p_user));
end $$;

revoke all on function public.account_has_records(uuid) from public,anon,authenticated;
revoke all on function public.close_account(uuid) from public,anon,authenticated;
grant execute on function public.account_has_records(uuid) to service_role;
grant execute on function public.close_account(uuid) to service_role;
