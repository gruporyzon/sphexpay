// Estado da apresentação. Vive só na memória desta aba: fechar ou recarregar volta aos números reais.
import { create } from "zustand";
import type { DemoTransaction } from "../../demo/types";
import { revenueAwards } from "../../config/revenueAwards";
import { MAX_ROWS, TARGETS, aimQueue, alertDelay, nextSale, readStage, saleDelay, saveStage, seedRows, stageBalance, totalCents, type AlertKind, type StageConfig, type StageWithdrawal } from "./presentationEngine";
import { showEvent } from "./eventStore";
import { moneyText } from "./parts";

export type StageMode = "" | "panel" | "alerts";
type State = {
  /** Existe uma apresentação montada; os números reais ficam guardados e nada se mistura. */
  staged: boolean;
  mode: StageMode;
  config: StageConfig;
  rows: DemoTransaction[];
  withdrawals: StageWithdrawal[];
  queue: number[];
  liveSales: number;
  alerts: number;
  /** Momento da próxima venda, para a contagem na tela. */
  nextAt: number;
  startedAt: number;
  award: string | null;
};
type Actions = {
  configure: (change: Partial<StageConfig>) => void;
  start: (mode: Exclude<StageMode, "">) => void;
  pause: () => void;
  restart: () => void;
  leave: () => void;
  dropNow: () => void;
  alertNow: () => void;
  withdraw: (cents: number) => boolean;
  clearAward: () => void;
};
let timer: ReturnType<typeof setTimeout> | undefined, turn = 0;
const stop = () => { clearTimeout(timer); timer = undefined; };
const target = (config: StageConfig) => TARGETS[config.target];

export const useStage = create<State & Actions>()((set, get) => {
  const schedule = () => {
    stop();
    const { mode, config } = get();
    if (!mode) return;
    const wait = mode === "panel" ? saleDelay(config) : alertDelay(config);
    set({ nextAt: Date.now() + wait });
    timer = setTimeout(() => { if (mode === "panel") sell(); else alert(); schedule(); }, wait);
  };
  const sell = () => {
    const { config, queue, rows } = get(), before = totalCents(rows), sale = nextSale(config, queue), sold = before + sale.row.amountCents;
    // Passou do limite da memória: as vendas mais antigas viram uma só, sem mudar o total.
    let next = [sale.row, ...rows];
    if (next.length > MAX_ROWS) {
      const keep = next.slice(0, MAX_ROWS - 1), rest = next.slice(MAX_ROWS - 1), base = rest[0];
      next = [...keep, { ...base, amountCents: totalCents(rest), grossAmountCents: totalCents(rest), feeCents: rest.reduce((sum, row) => sum + row.feeCents, 0), netAmountCents: rest.reduce((sum, row) => sum + row.netAmountCents, 0) }];
    }
    const award = revenueAwards.find((item) => before < item.target * 100 && sold >= item.target * 100);
    set({ rows: next, queue: sale.queue, liveSales: get().liveSales + 1, award: award ? award.id : get().award });
    if (award && target(config)) set({ queue: aimQueue(target(config), sold) });
    const place = config.island && config.notify ? (turn++ % 2 ? "toast" : "island") : config.island ? "island" : config.notify ? "toast" : null;
    if (place && !document.hidden) showEvent({ kind: "sale", place, title: "Venda aprovada no " + sale.row.paymentMethod, detail: sale.row.productName, cents: sale.row.amountCents });
  };
  const alert = () => {
    const { config } = get(), kinds = (Object.keys(config.kinds) as AlertKind[]).filter((kind) => config.kinds[kind]);
    if (!kinds.length || document.hidden) return;
    const kind = kinds[turn % kinds.length], place = config.place === "both" ? (turn % 2 ? "toast" : "island") : config.place, cents = nextSale(config, []).row.amountCents;
    turn++;
    const text: Record<AlertKind, [string, string]> = {
      sale: ["Venda aprovada no Pix", "Mentoria script"], pix: ["Pix gerado", "Esperando o pagamento"], goal: ["Meta do dia", "Você chegou lá"], payout: ["Saque enviado", "A caminho do banco"],
      declined: ["Cartão recusado", "O cliente pode tentar de novo"], refund: ["Estorno", "Valor devolvido ao cliente"], day: ["Bom trabalho hoje", "Confira o resultado do seu dia"],
    };
    showEvent({ kind, place, title: text[kind][0], detail: text[kind][1], cents: kind === "day" ? undefined : cents });
    set({ alerts: get().alerts + 1 });
  };
  const build = () => {
    const { config } = get(), rows = seedRows(config.startCents);
    set({ staged: true, rows, withdrawals: [], liveSales: 0, startedAt: Date.now(), award: null, queue: aimQueue(target(config), totalCents(rows)) });
  };
  return {
    staged: false, mode: "", config: readStage(), rows: [], withdrawals: [], queue: [], liveSales: 0, alerts: 0, nextAt: 0, startedAt: 0, award: null,
    configure: (change) => {
      const config = { ...get().config, ...change };
      saveStage(config);
      set({ config });
      if ("target" in change && get().staged) set({ queue: aimQueue(target(config), totalCents(get().rows)) });
      if (get().mode && ("step" in change || "exact" in change || "amount" in change || "unit" in change)) schedule();
    },
    start: (mode) => { if (mode === "panel" && !get().staged) build(); set({ mode }); schedule(); },
    pause: () => { stop(); set({ mode: "", nextAt: 0 }); },
    restart: () => { build(); if (get().mode === "panel") schedule(); },
    leave: () => { stop(); set({ staged: false, mode: "", rows: [], withdrawals: [], queue: [], liveSales: 0, alerts: 0, nextAt: 0, award: null }); },
    dropNow: () => { if (get().mode !== "panel") return; sell(); schedule(); },
    alertNow: () => alert(),
    withdraw: (cents) => {
      const { rows, withdrawals } = get();
      if (!Number.isInteger(cents) || cents <= 0 || cents > stageBalance(rows, withdrawals)) return false;
      set({ withdrawals: [{ id: "stage-payout-" + Date.now(), cents, at: Date.now() }, ...withdrawals] });
      if (get().config.notify) setTimeout(() => showEvent({ kind: "payout", place: "toast", title: "Saque enviado", detail: moneyText(cents) + " a caminho do banco" }), 900);
      return true;
    },
    clearAward: () => set({ award: null }),
  };
});
