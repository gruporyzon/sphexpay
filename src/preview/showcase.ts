// Modo vitrine das prévias da Vercel.
// Só existe em builds de prévia (VERCEL_ENV=preview); no site oficial este código é
// removido no build. Abre o painel já dentro de uma conta de demonstração, com dados
// fictícios servidos aqui mesmo no navegador: nenhuma chamada chega ao Supabase, à
// Stripe ou às APIs reais, e nada é gravado.
// Para testar a prévia com login de verdade: abra com ?real=1 (?real=0 volta à vitrine).

const offKey = "spx-showcase-off";

function showcaseRequested(): boolean {
  if (import.meta.env.VITE_SHOWCASE !== "true") return false;
  try {
    const param = new URLSearchParams(location.search).get("real");
    if (param === "1") localStorage.setItem(offKey, "1");
    if (param === "0") localStorage.removeItem(offKey);
    return localStorage.getItem(offKey) !== "1";
  } catch {
    return true;
  }
}

export const isShowcase = showcaseRequested();

// A comparação direta com a variável faz o build oficial descartar todo o código abaixo.
if (import.meta.env.VITE_SHOWCASE === "true" && isShowcase) installShowcase();

function installShowcase() {
  const supabaseUrl = String(import.meta.env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
  const projectRef = (() => { try { return new URL(supabaseUrl).hostname.split(".")[0]; } catch { return ""; } })();
  const now = Date.now(), stamp = new Date(now - 2 * 86400000).toISOString();
  const user = {
    id: "00000000-0000-4000-8000-0000000005e1",
    email: "gruporyzon@gmail.com",
    aud: "authenticated",
    role: "authenticated",
    app_metadata: { provider: "email" },
    user_metadata: { full_name: "Grupo Ryzon" },
    created_at: "2026-10-01T12:00:00Z",
    factors: [],
  };
  const encode = (value: object) => btoa(JSON.stringify(value)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const expiresAt = Math.floor(now / 1000) + 30 * 86400;
  const accessToken = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: user.id, role: "authenticated", aal: "aal2", exp: expiresAt, email: user.email })}.vitrine`;
  const session = { access_token: accessToken, refresh_token: "vitrine", expires_at: expiresAt, expires_in: 30 * 86400, token_type: "bearer", user };
  const product = (id: string, name: string, price: number, category: string) => ({
    id, seller_id: user.id, name, slug: id, description: "Produto de demonstração.", category, tags: [], price_cents: price, currency: "BRL",
    product_type: "digital", status: "active", active: true, archived_at: null, deleted_at: null, billing_type: "one_time", created_at: stamp, updated_at: stamp, product_offers: [], payment_transactions: [],
  });
  const products = [
    product("00000000-0000-4000-8000-0000000005a1", "Mentoria Conecta Founders", 199700, "Mentoria"),
    product("00000000-0000-4000-8000-0000000005a2", "E-book Funil de Vendas", 4790, "E-book"),
    product("00000000-0000-4000-8000-0000000005a3", "Comunidade SaaS Pro", 9700, "Assinatura"),
  ];
  // Checkout da vitrine: salvar, publicar e abrir o link funcionam só neste navegador.
  const checkoutKey = "spx-showcase-checkout", offer = {
    id: "00000000-0000-4000-8000-0000000005b1", product_id: products[0].id, seller_id: user.id, name: "Oferta principal", price_cents: 199700, currency: "BRL",
    billing_type: "one_time", status: "active", is_default: true, installments: 1, created_at: stamp, updated_at: stamp,
  };
  const block = (type: string, props: object, index: number) => ({ id: `vitrine-${index}`, type, props });
  const checkout: Record<string, unknown> = {
    id: "00000000-0000-4000-8000-0000000005c1", product_id: products[0].id, seller_id: user.id, offer_id: offer.id, name: "Checkout principal", slug: "principal",
    template: "minimal", status: "published", is_default: true, published_version_id: null, lock_version: 1, created_at: stamp, updated_at: stamp, checkout_analytics_events: [],
    draft_layout: [
      block("title", { text: "Finalize sua compra", size: 36 }, 1), block("benefits", { title: "Você recebe", items: ["Acesso imediato", "Pagamento em ambiente seguro"], position: "summary" }, 2),
      block("buyer_form", { title: "Informações de contato" }, 3), block("order_summary", { title: "Resumo do pedido" }, 4), block("payment_methods", { title: "Pagamento" }, 5),
      block("button", { text: "Continuar para o pagamento" }, 6), block("footer", { text: "Compra protegida conforme os termos da oferta." }, 7),
    ],
    draft_design: {}, draft_settings: {},
  };
  try { Object.assign(checkout, JSON.parse(localStorage.getItem(checkoutKey) || "{}")); } catch { /* começa do zero */ }
  const checkoutRpc = (name: string, body: Record<string, unknown>): unknown => {
    if (name === "save_checkout_draft") {
      const lock = Number(checkout.lock_version) + 1;
      Object.assign(checkout, { draft_layout: body.p_layout, draft_design: body.p_design, draft_settings: body.p_settings, lock_version: lock, updated_at: new Date().toISOString() });
      try { localStorage.setItem(checkoutKey, JSON.stringify({ draft_layout: checkout.draft_layout, draft_design: checkout.draft_design, draft_settings: checkout.draft_settings })); } catch { /* sem armazenamento */ }
      return lock;
    }
    if (name === "publish_checkout") return { versionId: "vitrine", version: 1, lockVersion: checkout.lock_version };
    if (name === "get_published_checkout") return {
      checkoutId: checkout.id, name: checkout.name, slug: checkout.slug,
      product: { id: products[0].id, name: products[0].name, description: products[0].description, imageUrl: null, warrantyDays: 7, producerDisplayName: "Grupo Ryzon" },
      offer: { id: offer.id, name: offer.name, priceCents: offer.price_cents, currency: "BRL", billingType: "one_time", installments: 1 },
      version: { number: 1, layout: checkout.draft_layout, design: checkout.draft_design, settings: checkout.draft_settings, publishedAt: stamp },
    };
    return undefined;
  };
  const finance = {
    mode: "live", configured: true, connected: true, payoutsEnabled: true, chargesEnabled: true, detailsSubmitted: true,
    onboardingStatus: "complete", onboardingComplete: true, requirements: { currentlyDue: [], eventuallyDue: [], pastDue: [] },
    balance: { available: [{ amountCents: 1575297, currency: "BRL" }], pending: [{ amountCents: 846211, currency: "BRL" }] },
    schedule: { interval: "weekly", delayDays: 2, weeklyAnchor: "monday", monthlyAnchor: null },
    payouts: [], disputes: [], items: [], methods: { card: true, pix: true, boleto: true }, platformFeeBps: 350,
  };

  // A prévia abre direto no painel, sem passar pela página inicial nem pelo login.
  if (location.pathname === "/" || location.pathname === "/entrar") history.replaceState(history.state, "", "/app" + location.search + location.hash);

  try {
    if (projectRef) localStorage.setItem(`sb-${projectRef}-auth-token`, JSON.stringify(session));
    sessionStorage.setItem(`sphexpay:kyc-prompt-dismissed:${user.id}`, "1");
  } catch { /* armazenamento indisponível */ }

  const json = (body: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Content-Range": "0-0/0" },
  });
  const tableData = (table: string) => {
    if (table === "products" || table === "list_my_showcase_products") return products;
    if (table === "product_offers") return [offer];
    if (table === "product_checkouts") return [checkout];
    if (table === "profiles") return [{ id: user.id, full_name: "Grupo Ryzon", onboarding_completed: true }];
    if (table === "get_dashboard_demo_access") return true;
    return [];
  };
  // Conta ligada ao app: na vitrine, cartões, foto, idioma e apresentação ficam só neste navegador.
  const accountTables = ["app_account_sync", "app_wallet_cards"];
  const accountRow = (table: string): Record<string, unknown> | null => { try { return JSON.parse(localStorage.getItem("spx-showcase-" + table) || "null") as Record<string, unknown> | null; } catch { return null; } };
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url, location.href);
    const method = (init?.method || (input instanceof Request ? input.method : "GET")).toUpperCase();
    if (supabaseUrl && url.href.startsWith(supabaseUrl)) {
      const path = url.pathname;
      if (path.startsWith("/auth/v1/user")) return json(user);
      if (path.startsWith("/auth/v1/token")) return json(session);
      if (path.startsWith("/auth/v1/factors")) return json({ all: [], totp: [], phone: [] });
      if (path.startsWith("/auth/v1/logout")) return json(null, 204);
      if (path.startsWith("/auth/v1")) return json({});
      if (path.startsWith("/storage/v1")) return json([]);
      if (path.startsWith("/functions/v1")) return json({ ok: true, items: [] });
      const table = path.split("/").filter(Boolean).at(-1) || "";
      if (method !== "GET" && method !== "HEAD") {
        let body: Record<string, unknown> = {};
        try { body = JSON.parse(String(init?.body || "{}")) as Record<string, unknown>; } catch { /* corpo não é JSON */ }
        if (accountTables.includes(table)) { try { localStorage.setItem("spx-showcase-" + table, JSON.stringify({ ...accountRow(table), ...body })); } catch { /* sem armazenamento */ } return json([], 201); }
        return json(checkoutRpc(table, body) ?? []);
      }
      let data: unknown = accountTables.includes(table) ? [accountRow(table)].filter(Boolean) : tableData(table);
      const headers = init?.headers instanceof Headers ? init.headers.get("Accept") : (init?.headers as Record<string, string> | undefined)?.Accept ?? (init?.headers as Record<string, string> | undefined)?.accept;
      if (Array.isArray(data) && headers?.includes("vnd.pgrst.object")) data = data[0] ?? null;
      return json(data);
    }
    if (url.origin === location.origin && url.pathname.startsWith("/api/")) {
      if (method !== "GET") return json({ ok: true });
      return json(finance);
    }
    return realFetch(input, init);
  };

  // Tempo real: na vitrine não há servidor; o socket fica quieto em vez de tentar reconectar.
  const RealSocket = window.WebSocket;
  class QuietSocket extends EventTarget {
    static CONNECTING = 0; static OPEN = 1; static CLOSING = 2; static CLOSED = 3;
    readyState = 0; url: string; protocol = ""; extensions = ""; bufferedAmount = 0; binaryType: BinaryType = "blob";
    onopen = null; onclose = null; onerror = null; onmessage = null;
    constructor(url: string | URL) { super(); this.url = String(url); }
    send() {}
    close() { this.readyState = 3; }
  }
  window.WebSocket = new Proxy(RealSocket, {
    construct(target, args: [string | URL, (string | string[])?]) {
      return supabaseUrl && String(args[0]).includes(new URL(supabaseUrl).host) ? new QuietSocket(args[0]) : new target(...args);
    },
  });
}
