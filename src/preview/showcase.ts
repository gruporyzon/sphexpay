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

if (isShowcase) installShowcase();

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
    product_type: "digital", status: "active", billing_type: "one_time", created_at: stamp, updated_at: stamp, product_offers: [], payment_transactions: [],
  });
  const products = [
    product("00000000-0000-4000-8000-0000000005a1", "Mentoria Conecta Founders", 199700, "Mentoria"),
    product("00000000-0000-4000-8000-0000000005a2", "E-book Funil de Vendas", 4790, "E-book"),
    product("00000000-0000-4000-8000-0000000005a3", "Comunidade SaaS Pro", 9700, "Assinatura"),
  ];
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
    if (table === "profiles") return [{ id: user.id, full_name: "Grupo Ryzon", onboarding_completed: true }];
    if (table === "get_dashboard_demo_access") return true;
    return [];
  };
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
      if (method !== "GET" && method !== "HEAD") return json([]);
      const table = path.split("/").filter(Boolean).at(-1) || "";
      let data: unknown = tableData(table);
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
