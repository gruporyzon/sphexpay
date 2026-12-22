// Estado da apresentação no site. A sessão fica na conta: o que começa aqui aparece no app do iPhone, e o contrário também.
import { create } from "zustand";
import type { DemoTransaction } from "../../demo/types";
import { revenueAwards } from "../../config/revenueAwards";
import { Linha, limpaAjustes, limpaSessao, novaSessao, pausa, saca, saldo, segue, sessaoViva, type Ajustes, type Cadastrado, type Moeda, type Sessao, type TipoAviso, type Venda } from "../../shared/stage/timeline";
import { onAccountSync, shareChange } from "../../services/accountSync";
import { showEvent, type AlertKind } from "./eventStore";
import { methodName, toRow } from "./presentationEngine";
import { moneyText } from "./parts";

export type StageMode = "" | "panel" | "alerts";
type State = {
  /** Existe uma apresentação montada; os números reais ficam guardados e nada se mistura. */
  staged: boolean;
  mode: StageMode;
  config: Ajustes;
  session: Sessao | null;
  sales: Venda[];
  rows: DemoTransaction[];
  soldBrl: number;
  liveSales: number;
  alerts: number;
  nextAt: number;
  award: string | null;
  products: Cadastrado[];
  rates: Partial<Record<Moeda, number>>;
};
type Actions = {
  configure: (change: Partial<Ajustes>) => void;
  start: (mode: Exclude<StageMode, "">) => void;
  pause: () => void;
  restart: () => void;
  leave: () => void;
  /** Sai só nesta aba (troca de conta), sem encerrar nos outros aparelhos. */
  detach: () => void;
  dropNow: () => void;
  alertNow: () => void;
  withdraw: (cents: number) => boolean;
  clearAward: () => void;
  setSource: (products: Cadastrado[], rates: Partial<Record<Moeda, number>>) => void;
};
const key = "spx-stage-config-v2";
const readConfig = () => { try { return limpaAjustes(JSON.parse(localStorage.getItem(key) || "null")); } catch { return limpaAjustes(null); } };
const saveConfig = (config: Ajustes) => { try { localStorage.setItem(key, JSON.stringify(config)); } catch { /* sem armazenamento */ } };
let timer: ReturnType<typeof setTimeout> | undefined, turn = 0, line: Linha | null = null, cutting: ReturnType<typeof setTimeout> | undefined;
const stop = () => { clearTimeout(timer); timer = undefined; };
const alertDelay = (config: Ajustes) => ({ seg: 1000, min: 60_000, hora: 3_600_000 })[config.un] / Math.max(1, config.q);
const idle = { staged: false, mode: "" as StageMode, session: null, sales: [] as Venda[], rows: [] as DemoTransaction[], soldBrl: 0, liveSales: 0, nextAt: 0, award: null };

export const useStage = create<State & Actions>()((set, get) => {
  let seen = 0;
  const share = (delay = 0) => { const { config, session } = get(); seen = shareChange("stage", { v: 1, config, session }, delay); };
  const announce = (sale: Venda, session: Sessao) => {
    const { config } = get(), place = config.ilha && config.aviso ? (turn++ % 2 ? "toast" : "island") : config.ilha ? "island" : config.aviso ? "toast" : null;
    if (place && !document.hidden) showEvent({ kind: sale.status === "declined" ? "declined" : sale.status === "refunded" ? "refund" : "sale", place, title: sale.status === "declined" ? "Cartão recusado" : sale.status === "refunded" ? "Venda reembolsada" : sale.m === "transf" ? "Venda aprovada por transferência" : "Venda aprovada no " + methodName(sale.m), detail: session.prod[sale.p].n, person: sale.n, cents: sale.c, currency: session.moeda, staged: true });
  };
  // Anda até agora. Vendas de quando esta aba estava parada entram na hora certa, sem uma chuva de avisos.
  const tick = () => {
    stop();
    const { session } = get();
    if (!session || !line) return;
    if (!sessaoViva(session)) { set({ ...idle }); line = null; return; }
    const before = line.brl, fresh = line.anda();
    if (fresh.length) {
      const last = fresh[fresh.length - 1], recent = Date.now() - last.t < 4000, award = recent ? crossed(before, line.brl) : undefined;
      set({ sales: [...line.rows], rows: [...fresh.map((sale) => toRow(sale, session)).reverse(), ...get().rows], soldBrl: line.brl, liveSales: line.viva, award: award ?? get().award });
      if (recent) announce(last, session);
    }
    if (get().mode === "alerts") return;
    const next = line.proxima;
    set({ mode: next ? "panel" : "", nextAt: next ? next.t : 0 });
    if (next) timer = setTimeout(tick, Math.max(20, Math.min(30_000, next.t - Date.now())));
  };
  const mount = (session: Sessao | null) => {
    stop();
    if (!session || !sessaoViva(session)) { line = null; set({ ...idle }); return; }
    line = new Linha(session);
    line.anda();
    set({ staged: true, session, sales: [...line.rows], rows: line.rows.map((sale) => toRow(sale, session)), soldBrl: line.brl, liveSales: line.viva });
    tick();
  };
  const crossed = (before: number, after: number) => revenueAwards.find((item) => before < item.target * 100 && after >= item.target * 100)?.id;
  const change = (session: Sessao | null, delay = 0) => { mount(session); share(delay); };
  const build = () => { const { config, products, rates } = get(); return novaSessao(config, products, { cotacao: rates }); };
  const alertLoop = () => { stop(); timer = setTimeout(() => { alert(); alertLoop(); }, alertDelay(get().config)); set({ nextAt: Date.now() + alertDelay(get().config) }); };
  const alert = () => {
    const { config, products, rates } = get(), kinds = (Object.keys(config.tipos) as TipoAviso[]).filter((kind) => config.tipos[kind]);
    if (!kinds.length || document.hidden) return;
    const kind = kinds[turn % kinds.length], place = config.forma === "as" ? (turn % 2 ? "toast" : "island") : config.forma === "av" ? "toast" : "island";
    turn++;
    const sample = new Linha(segue(novaSessao(config, products, { cotacao: rates }), { ...config, aprovacao: 100, reembolso: 0 }, { ja: true })), sale = sample.anda(Date.now() + 5)[0] ?? sample.proxima, session = sample.s;
    if (!sale) return;
    const product = session.prod[sale.p].n, pix = session.moeda === "BRL";
    const text: Record<TipoAviso, [AlertKind, string, string]> = {
      venda: ["sale", sale.m === "transf" ? "Venda aprovada por transferência" : "Venda aprovada no " + methodName(sale.m), product], pixg: ["pix", pix ? "Pix gerado" : "Pagamento iniciado", product], meta: ["goal", "Meta do dia", "Você chegou lá"], saque: ["payout", "Saque enviado", "A caminho do banco"],
      rec: ["declined", "Cartão recusado", "O cliente pode tentar de novo"], est: ["refund", "Estorno", "Valor devolvido ao cliente"], dia: ["day", "Bom trabalho hoje", "Confira o resultado do seu dia"],
    };
    showEvent({ kind: text[kind][0], place, title: text[kind][1], detail: text[kind][2], cents: kind === "dia" ? undefined : sale.c, currency: session.moeda, staged: true });
    set({ alerts: get().alerts + 1 });
  };
  // O que mudou no iPhone chega por aqui.
  onAccountSync((row) => {
    if (row.stage_at <= seen) return;
    seen = row.stage_at;
    const doc = (row.stage && typeof row.stage === "object" ? row.stage : {}) as { config?: unknown; session?: unknown };
    const config = limpaAjustes(doc.config), session = limpaSessao(doc.session);
    saveConfig(config);
    set({ config });
    if (get().mode === "alerts" && !session) return;
    mount(session);
  });
  return {
    ...idle, config: readConfig(), alerts: 0, products: [], rates: {},
    configure: (changes) => {
      const config = { ...get().config, ...changes };
      saveConfig(config);
      set({ config });
      const rhythm = "passo" in changes || "exato" in changes || "ticket" in changes || "alvo" in changes || "aprovacao" in changes || "reembolso" in changes, { session, mode } = get();
      if (mode === "panel" && session && rhythm) {
        // Espera a pessoa soltar o controle para não abrir um trecho novo a cada movimento.
        clearTimeout(cutting);
        cutting = setTimeout(() => { const now = get(); if (now.mode === "panel" && now.session) change(segue(now.session, now.config, { falta: "alvo" in changes ? 0 : line?.faltam ?? 0 })); }, 350);
      } else { share(400); if (mode === "alerts") alertLoop(); }
    },
    start: (mode) => {
      if (mode === "alerts") { stop(); set({ mode }); alertLoop(); return; }
      const { session, config } = get();
      set({ mode: "panel" });
      change(segue(session ?? build(), config, { falta: line?.faltam ?? 0 }));
    },
    pause: () => {
      const { mode, session } = get();
      if (mode === "alerts") { stop(); set({ mode: "", nextAt: 0 }); if (session) tick(); return; }
      if (session) { set({ mode: "" }); change(pausa(session)); }
    },
    restart: () => { const running = get().mode === "panel", session = build(); set({ mode: running ? "panel" : "", award: null }); change(running ? segue(session, get().config) : session); },
    leave: () => { stop(); clearTimeout(cutting); const had = get().staged; line = null; set({ ...idle, alerts: 0 }); if (had) share(); },
    detach: () => { stop(); clearTimeout(cutting); line = null; seen = 0; set({ ...idle, alerts: 0 }); },
    dropNow: () => { const { mode, session, config } = get(); if (mode !== "panel" || !session) return; const before = line?.brl ?? 0; change(segue(session, config, { falta: line?.faltam ?? 0, ja: true })); const sale = line?.rows[0]; if (sale && line && line.viva) { announce(sale, line.s); const award = crossed(before, line.brl); if (award) set({ award }); } },
    alertNow: () => alert(),
    withdraw: (cents) => {
      const { session, sales, config } = get();
      if (!session || !Number.isInteger(cents) || cents <= 0 || cents > saldo(sales, session.saques).livre) return false;
      change(saca(session, cents));
      if (config.aviso) setTimeout(() => showEvent({ kind: "payout", place: "toast", title: "Saque enviado", detail: moneyText(cents, session.moeda) + " a caminho do banco", staged: true }), 900);
      return true;
    },
    clearAward: () => set({ award: null }),
    setSource: (products, rates) => set({ products, rates }),
  };
});
