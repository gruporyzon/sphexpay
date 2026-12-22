# Segurança da plataforma SphexPay

Este documento descreve as camadas de segurança do "nosso lado" da SphexPay.

> Atualização de 06/10/2026: o checkout público usa a API oficial Stripe Connect e
> Payment Element em iframe hospedado pela Stripe. PAN/CVV nunca passam pela SphexPay.
> O fluxo foi validado em TEST. As credenciais e o webhook de produção agora são LIVE,
> mas o processamento real permanece bloqueado (`STRIPE_LIVE_PAYMENTS_ENABLED=false`).
> Falta concluir o onboarding da plataforma Connect e habilitar a conta do vendedor.
> Novas contas são merchants com dashboard completo e responsabilidade da Stripe.
> Saldos demonstrativos não comprovam liquidação. Este documento cobre nosso backend e banco.

## 1. Camadas

| Camada | Tecnologia | Controle principal |
| --- | --- | --- |
| Transporte | Vercel (HTTPS obrigatório) | HSTS, cabeçalhos de segurança (`vercel.json`) |
| Autenticação | Supabase Auth | E-mail/senha + Google OAuth, verificação de e-mail, MFA TOTP |
| Backend serverless | Funções Vercel (`api/*`) | Bearer token Supabase, rate limiting, verificação de assinatura de webhook |
| Dados | Postgres/Supabase | RLS forçada, GRANTs mínimos, funções `SECURITY DEFINER` com `search_path` fixo |
| Auditoria | `public.security_audit_log` | Trilha append-only de eventos de segurança |

## 2. Fluxo de um pagamento confirmado

```
Comprador
  -> Checkout hospedado pelo parceiro processador (dados de cartão nunca tocam a SphexPay)
  -> Parceiro processa e confirma o pagamento
  -> Webhook assinado  POST /api/payments/webhook
       . valida IP (allowlist opcional)
       . valida header x-sphexpay-timestamp (tolerância 300s, anti-replay)
       . valida HMAC-SHA256 de "<timestamp>.<corpo bruto>" (segredo atual + anterior)
  -> server/payments/process-payment-event.js  ->  RPC process_payment_event (idempotente)
  -> payment_transactions / payment_transaction_events (RLS: dono lê; escrita só service_role)
  -> financial_event_outbox  ->  Web Push (falha de push nunca reverte o financeiro)
  -> Dashboard do vendedor (SELECT via RLS)
```

## 3. Cabeçalhos HTTP (`vercel.json`)

Aplicados a todas as rotas: `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`,
`X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`,
`Cross-Origin-Opener-Policy: same-origin`, `Permissions-Policy` (nega câmera, geolocalização,
pagamento, USB; microfone só `self` para o assistente de voz).

A **CSP** é enforcing nas rotas públicas `/pay/*`, permitindo os domínios oficiais
Stripe necessários aos iframes/scripts e Link. Nas demais páginas permanece
`Content-Security-Policy-Report-Only` para validação. Depois de
confirmar que não há violações legítimas no app rodando (Vite/Tailwind/Supabase/Recharts),
promover para `Content-Security-Policy` (enforcing) e ajustar `connect-src` com a URL exata do
projeto Supabase. `connect-src` também libera `https://viacep.com.br` (consulta de CEP no
cadastro/KYC — só leitura de endereço público, sem dado sensível).

Rotas `/api/*` recebem ainda `Cache-Control: no-store` e `X-Robots-Tag: noindex`.

## 4. Autenticação e verificação em duas etapas (MFA)

- Provedor: Supabase Auth. Somente a chave publicável (anon) vai ao frontend; `service_role`
  é exclusiva do backend.
- MFA TOTP nativo do Supabase. Ativação em **Configurações › Segurança**
  (`src/components/settings/TwoFactorCard.tsx`). Requer habilitar MFA TOTP no painel do
  Supabase (Authentication › Providers/MFA) — sem variável de ambiente adicional.
- No login, se a conta tem MFA ativo a sessão volta em `aal1` e o `LoginPage` exige o código
  TOTP antes de navegar (`src/components/auth/TwoFactorChallenge.tsx`).
- Enforcement: `src/routes/RequireAAL2.tsx` protege as rotas mais sensíveis (`/app/saques`,
  `/app/integracoes`). Configurações **não** é protegida (é onde o MFA é gerenciado) para
  evitar lockout.
- Contas sem MFA não são bloqueadas — o enforcement se aplica a quem optou pelo segundo fator.
- Aparelhos conectados (**Configurações › Segurança**): `my_sessions()` lista só as sessões do
  próprio `auth.uid()` em `auth.sessions` (aparelho, IP, último acesso, nível aal), só leitura.
  Encerrar acesso usa apenas a API oficial `auth.signOut({scope:'others'})`; a SphexPay não
  apaga linhas do schema `auth`. Nome de exibição via `auth.updateUser`.

## 5. Rate limiting

`server/security/rateLimit.js` — janela deslizante em memória por chave (userId/IP).
Limites atuais: `/api/push/send` 60/min por usuário; `/api/notifications/generate` 8/min por
usuário. Checkout Stripe: criação de sessão 30/min por IP; consulta de confirmação 90/min.

> Limitação: o estado é por instância da função serverless. Sob escala horizontal o limite é
> aproximado. Produção deve migrar para um store compartilhado (Upstash Redis / Vercel KV)
> mantendo a mesma interface.

## 6. Verificação de webhook

Stripe usa `/api/stripe/webhook`, assinatura oficial `Stripe-Signature` sobre o corpo
bruto e `STRIPE_WEBHOOK_SECRET`, com verificação da sessão/PaymentIntent na conta Connect.
Pagamentos Test preservam pedido e recibos assinados, sem gerar receita, saldo ou outbox financeiro.
A RPC exige uma conta explicitamente classificada como Test ou Live; legado requer reconciliação.
O GET de confirmação é somente leitura; redirect e frontend não aprovam transações.
O protocolo abaixo é do processador legado e não substitui a assinatura oficial Stripe.

`api/payments/webhook.js`:
- Corpo bruto (`bodyParser` desligado) para HMAC byte a byte.
- Header `x-sphexpay-timestamp` obrigatório; rejeita fora de 300s (anti-replay).
- Assinatura `x-sphexpay-signature` = HMAC-SHA256 de `"<timestamp>.<corpo>"`.
- Rotação de segredo: aceita `PAYMENT_WEBHOOK_SECRET` e `PAYMENT_WEBHOOK_SECRET_PREVIOUS`.
- Allowlist de IP opcional (`PAYMENT_WEBHOOK_IP_ALLOWLIST`).
- Toda tentativa (aceita/rejeitada) é registrada em `security_audit_log` sem PII do corpo.
- Idempotência garantida pela RPC `process_payment_event` + `payment_transaction_events`.

> Nota de integração: `server/security/rawBody.js` lê o corpo do stream quando disponível e
> cai para `JSON.stringify` caso o runtime já tenha consumido o corpo. Ao integrar o parceiro
> real, confirmar que a função da Vercel entrega o corpo **bruto** (pode exigir `micro`/
> `buffer()` ou runtime edge) antes de depender da verificação de assinatura em produção.

## 7. Banco de dados

- RLS habilitada **e forçada** (`force row level security`) nas tabelas financeiras/negócio,
  o que impede bypass mesmo por roles com privilégio de owner.
- `anon` sem acesso a tabelas de negócio.
- `authenticated` recebe apenas DML necessário; tabelas de log de transação são somente
  leitura para o frontend (escrita apenas via `service_role`/RPC).
- Funções `SECURITY DEFINER` com `set search_path` fixo.
- Papel `admin`: via `auth.jwt() -> app_metadata -> role = 'admin'`, concedido manualmente
  (`supabase/promote_dashboard_admin.sql`). Usado por `is_dashboard_admin()`.

## 8. Trilha de auditoria (`public.security_audit_log`)

Append-only. `authenticated` lê só as próprias linhas; escrita apenas por `service_role`.
Nunca armazena PAN, CVV, PII do comprador nem IP em claro (apenas `sha256(salt + ip)`).

Eventos registrados: `mfa.enrolled`, `mfa.unenrolled`, `mfa.challenge_succeeded`,
`mfa.challenge_failed`, `webhook.accepted`, `webhook.rejected`, `kyc.submitted`,
`kyc.document_reviewed`, `kyc.profile_reviewed`.

RPC `record_security_event(p_event_type, p_metadata)` — usada pelo frontend para eventos do
próprio usuário. Retenção: 400 dias via `prune_security_audit_log()` — agendar com pg_cron ou
rotina externa (passo operacional, não incluído nas migrations).

## 9. Módulo de verificação (KYC — documentos do merchant)

Fluxo de cadastro e envio de documentos para compliance (`/app/verificacao`).

- **Tabelas:** `public.kyc_profiles` (1 por merchant) e `public.kyc_documents` (metadados;
  o binário nunca fica em tabela). RLS habilitada e forçada; `anon` sem acesso.
- **Bucket privado `kyc-documents`** (`public = false`, mime `image/jpeg|image/png|application/pdf`,
  limite 10 MB). Policies em `storage.objects`: dono lê/escreve apenas a própria pasta
  (`<user_id>/...`); admin lê tudo. Sem leitura pública.
- **Upload:** Edge Function `kyc-document-upload` — valida tamanho, mime declarado, extensão e a
  **assinatura real dos bytes** (validador embutido na função) antes de gravar com
  `service_role`. Recusa arquivo cujo conteúdo não corresponde ao formato.
- **Transição de status:** o merchant só chega a `pending` pela RPC `public.kyc_submit()`
  (`SECURITY DEFINER`, valida campos e documentos obrigatórios). Um trigger
  (`kyc_profiles_guard`) impede o cliente de definir `approved`/`rejected`/`needs_more_info`
  ou de alterar colunas de análise.
- **Análise:** Edge Function `kyc-review` (ações `list` / `detail` / `review`) — exige
  usuário autenticado com `app_metadata.role === 'admin'`. Endpoint único porque o plano
  Vercel Hobby limita as funções em `api/`. A leitura dos arquivos pelo analista é sempre
  por **URL assinada de 300 s** gerada com `service_role`; o binário não passa pelo backend.
- **Auditoria:** `kyc.submitted`, `kyc.document_reviewed`, `kyc.profile_reviewed` em
  `security_audit_log`.
- Classificação dos dados: ver `docs/DATA-CLASSIFICATION.md`.

### Métodos de pagamento e liberação após verificação

- Checkout aceita cartão, Pix e boleto (`server/stripe/payments.js`). Cada método só entra na
  sessão da Stripe se estiver habilitado no produto **e** ativo na conta conectada
  (`card_payments`, `pix_payments`, `boleto_payments`); Pix e boleto só em BRL e dentro dos
  limites da Stripe Brasil. CPF/CNPJ do boleto é coletado pela própria Stripe — não passa nem
  fica na SphexPay.
- Em produção (`sk_live_`), a sessão só é criada se `kyc_profiles.status = 'approved'` do
  vendedor; sem verificação aprovada, o checkout mostra que o vendedor está em verificação.
- Pix e boleto são assíncronos: o webhook trata `payment_intent.processing`,
  `payment_intent.canceled` (expirou → recusado) e `checkout.session.async_payment_*`, e grava o
  método real via `apply_stripe_payment_v2` (a versão antiga segue como atalho para cartão).

### Assinatura recorrente

- Oferta com `billing_type = 'subscription'` cria Checkout em `mode: subscription` na conta
  conectada, só com cartão, com `application_fee_percent` da mesma regra de taxa (`fee_rule`).
- Webhook: `invoice.paid` / `invoice.payment_failed` geram uma venda por fatura
  (`apply_stripe_subscription_invoice`); `customer.subscription.updated/deleted` atualizam o
  status (`apply_stripe_subscription_status`); `charge.refunded` de fatura marca só aquela venda
  (`apply_stripe_invoice_refund`). Antes de gravar, o servidor relê assinatura, fatura,
  pagamento e a sessão de Checkout na Stripe e confere pedido, conta, vendedor, produto, valor e
  taxa (tolerância de 1 centavo pelo arredondamento percentual).
- Assinaturas criadas fora da SphexPay (sem `sphex_order_id`) são ignoradas. Em modo teste nada
  vira receita.

### Saldo e repasses (Financeiro → Saques)

- `GET /api/stripe/connect/status?view=finance` (`server/stripe/finance.js`) — somente
  leitura, exige Bearer token Supabase e usa a conta conectada do próprio usuário
  (`findConnection` + checagem de `metadata.sphex_user_id`). Consulta `balance`, `payouts`
  e a agenda de repasses com o cabeçalho `Stripe-Account`.
- A resposta é filtrada: do banco de destino saem apenas nome do banco e os 4 últimos
  dígitos. Não há saque manual: a Stripe repassa automaticamente para a conta cadastrada
  no onboarding; a troca de conta ou de agenda é feita no painel da Stripe.

### Reembolsos, contestações, clientes e carrinhos (Vendas e Relatórios)

- `POST /api/stripe/connect/status?action=refund` (`server/stripe/sales.js`): reembolso total.
  A venda é carregada por `transaction_id` **e** `user_id` do token, e o `stripe_account_id`
  gravado na venda precisa ser o da conta conectada do próprio usuário. Só vendas `approved`,
  dentro do prazo da Stripe (Pix 90, boleto 30, cartão 180 dias). Idempotência
  `sphex-refund-<id>`, rate limit de 10 a cada 10 min por usuário e registro
  `sale_refund_requested` na auditoria. Quem tem MFA verificado precisa de sessão `aal2`
  (`requireStepUp`). O status só muda para `refunded` quando o webhook assinado confirma.
- Webhook: `charge.dispute.created|updated|closed` consulta a disputa atual na Stripe e grava
  via `apply_stripe_dispute` (só `service_role`): aberta → `chargeback`, ganha → volta a
  `approved`. Contestações listadas por `GET ?view=disputes`, sempre da conta do usuário.
- Cobrança personalizada (`server/stripe/charges.js`, `POST ?action=charge|void-charge`):
  fatura avulsa `send_invoice` criada na conta conectada do próprio usuário, com
  `application_fee_amount` calculado no servidor (`STRIPE_PLATFORM_FEE_BPS`) e métodos
  conferidos contra as capabilities da conta. Em live exige KYC aprovado e
  `STRIPE_LIVE_PAYMENTS_ENABLED`. Idempotência pelo `requestKey` (id da cobrança), limite de 20
  a cada 10 min. Tabela `custom_charges` com RLS forçada: o dono só lê. A venda só nasce
  pelo webhook (`invoice.paid|payment_failed|voided|marked_uncollectible` com
  `sphex_charge_id`) via `apply_custom_charge_invoice` (só `service_role`), que confere conta,
  fatura e valor e não gera receita para contas de teste.
- Afiliados: o checkout aceita `affiliateCode` (`AFF-...`, validado por regex). O servidor só
  atribui se o afiliado for do mesmo vendedor, estiver `active`, tiver o produto vinculado e
  não for o próprio comprador (e-mail igual); a comissão é calculada no servidor e limitada
  ao valor da venda (constraint). Código inválido não bloqueia a compra. Relatório por
  `my_affiliate_sales` e baixa da comissão por `set_affiliate_commission_paid` (só pedidos
  aprovados do próprio vendedor; tabela `affiliate_commission_payments` com RLS, dono só lê).
  A SphexPay não paga o afiliado: o vendedor paga fora e registra aqui.
- Produtos físicos: `shipping_rates` com RLS forçada (dono lê e escreve os próprios). O checkout
  só lista fretes ativos de produto `physical` publicado (`get_checkout_shipping_rates`, anon). Na
  criação do pagamento, o servidor exige frete válido do próprio vendedor e endereço completo
  (CEP, UF da lista oficial), recalcula o total (produto + frete) e a taxa, e envia o frete como
  item separado; o webhook continua conferindo o total do pedido. Endereço guardado no pedido
  (`shipping_address`) e visível só ao vendedor (`my_shipments`); `update_shipment` aceita só os
  status previstos e rastreio com caracteres seguros.
- Cupons: o checkout envia só o código (`couponCode`, regex). O servidor busca o cupom do próprio
  produto e vendedor e confere status, datas, limite total e por cliente, primeira compra,
  oferta, assinatura, valor mínimo e métodos (a sessão da Stripe fica restrita aos métodos do
  cupom). O produto nunca fica abaixo de 1,00 na moeda. A prévia (`GET ?coupon=`) usa o mesmo
  código, com rate limit. `uses_count` só sobe por trigger quando o pedido vira `approved`.
- Indicação de vendedores: tabelas `referral_codes`, `seller_referrals` e `referral_payouts` com
  RLS forçada e sem acesso direto do cliente; tudo por RPC. `claim_referral` só vincula conta
  com até 7 dias, sem venda aprovada, uma vez, sem autoindicação. Comissão fixa no banco
  (`referral_commission_bps` = 10% da taxa) por 12 meses, só vendas live aprovadas. Quem indica
  vê só o primeiro nome do indicado e valores. Pagamento mensal registrado pela equipe
  (`admin_referral_month` / `admin_mark_referral_paid`, exigem `is_dashboard_admin`).
- Equipe com 3 cargos (`team_members`, RLS forçada, sem acesso direto): o dono convida por
  e-mail com cargo fixo (`admin`, `finance`, `support`). O convite é um código aleatório de uso
  único; o banco guarda só o `sha256`, vale 7 dias e só é aceito pela conta cujo e-mail no JWT é
  o convidado. Máximo de 20 pessoas. Remover acesso zera o código e encerra a leitura na hora.
  - `team_can(dono, permissão)` é a única regra de cargo no banco; o servidor repete o mesmo mapa
    em `server/security/teamAccess.js` para `?view=finance|disputes&seller=`.
  - Políticas novas só de SELECT e permissivas (somam às do dono): `payment_transactions`,
    `products` (vendas) e `custom_charges` (financeiro). Nenhuma de INSERT/UPDATE/DELETE.
  - Por isso toda leitura do cliente nessas tabelas filtra a conta explicitamente (`user_id` /
    `seller_id`): o catálogo (`productServiceV2.list/get`) usa sempre o próprio id, e as
    cobranças usam a conta ativa. Sem esse filtro o colaborador veria dados misturados.
  - As RPCs `seller_*` recebem `p_seller` (nulo = própria conta) e conferem `team_can`; as
    antigas `my_*` viraram atalhos com nulo. Só `support` e `admin` atualizam envio.
  - Ficam só com o dono: reembolso (servidor usa a conta do próprio usuário), cobrança, conta
    Stripe, verificação, afiliados, integrações, indicações e segurança.
  - Catálogo (fase 2, `20261022130000_team_catalog`): `catalog.write` só para `admin`. Políticas
    permissivas de escrita em `products` (INSERT/UPDATE, sem DELETE), `product_offers`,
    `product_checkouts`, `product_coupons`, `product_order_bumps`, `product_funnel_steps`,
    `product_funnel_settings`, `product_links` e `shipping_rates`, sempre presas a um produto da
    mesma conta; leitura de `checkout_versions` e `checkout_analytics_events`.
  - Continuam só do dono: coprodução e afiliados do produto (divisão de dinheiro), entrega e
    rastreamento (guardam credenciais), formas de pagamento (servidor usa a conta Stripe do próprio
    usuário), vitrine e exclusão definitiva. `create_product_v2` cria a entrega do colaborador
    sempre como "apenas pagamento".
  - Gatilho `catalog_seller_immutable` impede trocar `seller_id` de qualquer registro do catálogo
    (quem administra duas contas não move itens entre elas).
  - As funções de checkout (`save_checkout_draft`, `publish_checkout`, `restore_checkout_version`,
    `set_default_checkout`) agem na conta dona do checkout e conferem `team_can`; versões e
    histórico gravam o usuário real (`created_by`, `actor_id`; a inserção da equipe exige
    `actor_id = auth.uid()`).
  - Leituras do cliente no catálogo filtram a conta ativa explicitamente (produtos, cupons, fretes,
    links via `seller_payment_links`).
  - Armazenamento: `product_images_team_insert` (pasta da conta, cargo conferido) e
    `checkout_media_team_insert` ({conta}/{checkout}/arquivo, checkout da conta). A regra antiga
    `checkout_media_owner_insert` comparava a pasta com o nome do checkout e nunca liberava; a
    nova cobre também o dono.
- `my_customers()` e `my_abandoned_checkouts()` (SECURITY DEFINER, `authenticated`): devolvem
  só pedidos do próprio vendedor (`auth.uid()`) e de contas `live`. O e-mail do comprador fica
  visível apenas para o vendedor daquela venda.

### Webhooks de saída (Integrações)

- Tabelas `seller_webhooks` e `webhook_deliveries` com RLS forçada: o dono lê (o segredo **não**
  está entre as colunas liberadas) e remove; criação e edição só pelas RPCs
  `create_seller_webhook`, `update_seller_webhook`, `reveal_seller_webhook_secret` e
  `send_test_seller_webhook` (máx. 10 webhooks; teste limitado a 1 a cada 30 s).
- URL: só `https://` público — sem IP literal, `localhost`, domínios internos
  (`.local`, `.internal`…), credenciais na URL ou porta diferente de 443
  (`webhook_url_allowed`). Reduz SSRF a partir do banco.
- Envio pelo banco (`pg_net`) a cada minuto (`pg_cron`, job `dispatch-seller-webhooks`), com
  `X-SphexPay-Signature: v1=HMAC-SHA256(segredo, "<timestamp>.<corpo>")`, timeout de 5 s e até
  7 tentativas com espera crescente. Corpo e resposta do endpoint não são guardados além do
  necessário; entregas concluídas são apagadas após 30 dias (`prune-webhook-deliveries`).
- O payload leva apenas dados da própria venda do vendedor (valor, produto, nome de exibição
  do comprador, método). Nenhum dado de cartão.

### Avisos automáticos (venda real e lembretes de faturamento)

- Gatilho `payment_transactions_push`: quando uma venda Stripe vira `approved` ou `pending`, o
  banco chama `public.sphex_notify` (pg_net, assíncrono, depois do commit). Qualquer falha no
  aviso é engolida no gatilho: nunca bloqueia nem desfaz a venda.
- Agendador `revenue-reminders` (pg_cron, toda hora cheia) chama o mesmo caminho; o servidor
  calcula o horário de Brasília e só envia nos horários do vendedor (padrão 0h, 8h, 12h, 15h, 18h
  e 20h). `revenue_reminder_log` garante um envio por vendedor e horário.
- Destino: `https://www.sphexpay.com.br/api/push/send` com o cabeçalho `x-sphex-notify`. O valor
  é o segredo `sphex_notify_token` do Vault, gerado dentro do banco (64 hex) e nunca exposto. O
  servidor confere com `sphex_notify_token_ok` (execução só para `service_role`); sem token
  válido responde 401 e cai no fluxo normal de sessão.
- Conteúdo: venda = só "Venda aprovada!"/"Venda pendente" e "Valor: R$ …"; lembrete = total de
  vendas aprovadas em reais, de produção, do dia de Brasília (`revenue_reminder_targets`, só
  `service_role`). Nada de nome de comprador, e-mail ou produto no aviso.
- Preferências em `revenue_reminder_settings` (RLS forçada, cada pessoa só a própria linha;
  horários limitados à lista fixa por `check`).

## 10. Inventário de segredos

| Segredo | Onde vive | Acesso | Rotação |
| --- | --- | --- | --- |
| `SUPABASE_SERVICE_ROLE_KEY` | Env da Vercel (server) | Backend serverless | Trimestral + on-incident |
| `VAPID_PRIVATE_KEY` | Env da Vercel (server) | `server/push/*` | Anual + on-incident (revoga todas as subscriptions) |
| `PAYMENT_WEBHOOK_SECRET` / `_PREVIOUS` | Env da Vercel (server) + painel do parceiro | Webhook | Trimestral, com janela usando `_PREVIOUS` |
| `PAYMENT_WEBHOOK_IP_ALLOWLIST` | Env da Vercel (server) | Webhook | Conforme o parceiro publicar IPs |
| `OPENAI_API_KEY` | Env da Vercel (server) | `server/notifications/*` | Trimestral + on-incident |
| `STRIPE_SECRET_KEY` | Env da Vercel (server) | `server/stripe/*` | Rotacionar no dashboard da Stripe + on-incident. Nunca no frontend. |
| `STRIPE_WEBHOOK_SECRET` | Env da Vercel (server) | Webhook oficial Stripe | Rotacionar com a destination correspondente e validar entrega. |
| `sphex_notify_token` | Vault do Supabase (gerado no banco) | `sphex_notify` (banco) e `sphex_notify_token_ok` (só `service_role`) | Apagar o segredo e reaplicar a migration `20261022140000` gera outro |
| `SECURITY_AUDIT_IP_SALT` | Env da Vercel (server) | `server/security/auditLog.js` | Não rotacionar sem migração (invalida correlação de hashes antigos) |

Regras: nunca no frontend, nunca no repositório (`.env` e `.env.*` estão no `.gitignore`;
`.env.example` só tem placeholders). Chaves `VITE_*` são públicas por definição — só a URL e a
chave publicável do Supabase, além de `VITE_STRIPE_PUBLISHABLE_KEY` (`pk_test_*` ou
`pk_live_*`). Esta chave Stripe é pública; o backend confere seu modo antes de reservar.

### Procedimento de rotação de `PAYMENT_WEBHOOK_SECRET`

1. Gerar novo segredo. Definir `PAYMENT_WEBHOOK_SECRET_PREVIOUS` = valor atual.
2. Definir `PAYMENT_WEBHOOK_SECRET` = novo valor. Deploy.
3. Atualizar o segredo no painel do parceiro processador.
4. Após confirmar que os webhooks chegam assinados com o novo segredo, remover
   `PAYMENT_WEBHOOK_SECRET_PREVIOUS`. Deploy.

## 11. Resposta a incidentes (mínimo)

1. Rotacionar o segredo comprometido (ver inventário).
2. Revogar sessões pelo painel do Supabase (Authentication › Users) e/ou forçar re-login.
3. Se envolver o parceiro processador: acionar o contato de segurança dele e invalidar as
   credenciais de integração.
4. Consultar `security_audit_log` e os logs da Vercel para escopo temporal.
5. Comunicar as partes afetadas conforme a LGPD, se houver dado pessoal envolvido.

## 12. Dependências

Rodar `npm audit` a cada release. Vulnerabilidades altas/críticas com correção não-breaking
devem ser aplicadas antes do deploy. Registrar exceções aqui com justificativa e prazo.

Estado em 2026-09-08 (`npm audit --omit=dev`): 4 avisos (1 moderado `postcss`, 3 altos
`react-router`/`react-router-dom` 7.12–7.18). Todos com correção via `npm audit fix` dentro
do range 7.x (não-breaking). O aviso `react-router` (GHSA-qwww-vcr4-c8h2) afeta apenas o
**RSC Mode**, que esta aplicação não usa (SPA Vite com `BrowserRouter`). Ação: aplicar
`npm audit fix` na próxima janela de manutenção e revalidar `npm run test`/`build`.

## 13. Verificação

Ver a seção "Verificação" do plano de segurança e os testes:
`src/test/securityHeaders.test.ts`, `src/test/webhookSecurity.test.ts`,
`src/test/securityHardeningMigration.test.ts`, `src/test/twoFactor.test.tsx`,
`supabase/tests/security_hardening_rls.sql`.

## Conta ligada entre site e app (`app_account_sync`)

- Uma linha por conta com idioma, foto de perfil reduzida e ajustes da apresentação. RLS habilitada: cada conta só lê e
  muda a própria linha; `anon` sem acesso.
- Nenhuma venda, saldo, saque ou dado de cartão passa por essa tabela. A apresentação guarda só ajustes e uma semente:
  os números simulados são calculados em cada aparelho e nunca entram nas tabelas financeiras.
- Foto e ajustes têm formato e tamanho limitados no banco.
