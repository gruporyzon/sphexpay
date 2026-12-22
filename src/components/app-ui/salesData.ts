// Contas dos gráficos a partir das vendas: medidas, períodos e conexões entre pagamento e produto.
import { convertCents, type Currency, type ExchangeRate, type FinancialTransaction } from "../../lib/dashboardFinance";
import { methodLabel, summarizeTransactions } from "../../features/finance/financeSummary";
import type { LineChartData } from "./lineChart";
import type { ConnectionFlow, ConnectionNode } from "./Connections";
import { uiLocale } from "../../i18n/localeStore";
import { deltaOf, moneyText, shortNumber } from "./parts";

const DAY = 86_400_000;
export type Bounds = { start: Date; end: Date };
export type Metric = "gross" | "count" | "ticket" | "net" | "fees" | "approval";
export const metricLabel: Record<Metric, string> = { gross: "Total vendido", count: "Vendas", ticket: "Ticket médio", net: "Líquido", fees: "Taxas", approval: "Aprovação" };
const isMoney = (metric: Metric) => metric !== "count" && metric !== "approval";
export const metricText = (metric: Metric, value: number, currency: string) => (isMoney(metric) ? moneyText(value, currency) : metric === "approval" ? Math.round(value) + "%" : Math.round(value).toLocaleString(uiLocale()));

export function measure(metric: Metric, rows: FinancialTransaction[], currency: Currency) {
  const summary = summarizeTransactions(rows, currency);
  return { gross: summary.grossCents, count: summary.approvedCount, ticket: summary.averageTicketCents, net: summary.netCents, fees: summary.feesCents, approval: summary.approvalRate }[metric];
}
/** Devolve null quando falta cotação: é melhor avisar do que somar moedas diferentes. */
export function inCurrency(rows: FinancialTransaction[], currency: Currency, rates: ExchangeRate[]): FinancialTransaction[] | null {
  const result: FinancialTransaction[] = [];
  for (const row of rows) {
    if (row.currency === currency) { result.push(row); continue; }
    const convert = (cents: number) => convertCents(cents, row.currency, currency, rates)?.amountCents;
    const amount = convert(row.amountCents), fee = convert(row.feeCents), gross = convert(row.grossAmountCents ?? row.amountCents), net = convert(row.netAmountCents ?? row.amountCents - row.feeCents);
    if ([amount, fee, gross, net].some((value) => value === undefined || !Number.isFinite(value))) return null;
    result.push({ ...row, currency, amountCents: amount!, feeCents: fee!, grossAmountCents: gross!, netAmountCents: net! });
  }
  return result;
}

export function slices(bounds: Bounds) {
  const days = Math.max(1, Math.round((bounds.end.getTime() - bounds.start.getTime()) / DAY));
  const count = days <= 1 ? 24 : days <= 31 ? days : days <= 120 ? Math.ceil(days / 7) : Math.min(24, Math.ceil(days / 30));
  const size = days <= 1 ? DAY / 24 : days <= 31 ? DAY : days <= 120 ? 7 * DAY : Math.ceil(days / count) * DAY;
  return { days, count, size };
}
const dayText = (at: Date) => new Intl.DateTimeFormat(uiLocale(), { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" }).format(at);
export function sliceLabels(bounds: Bounds) {
  const { days, count, size } = slices(bounds);
  return Array.from({ length: count }, (_, i) => (days <= 1 ? String(i).padStart(2, "0") + "h" : dayText(new Date(bounds.start.getTime() + i * size + 1))));
}
function bucket(rows: FinancialTransaction[], start: number, count: number, size: number) {
  const groups = Array.from({ length: count }, () => [] as FinancialTransaction[]);
  for (const row of rows) { const index = Math.floor((Date.parse(row.occurredAt) - start) / size); if (index >= 0 && index < count) groups[index].push(row); }
  return groups;
}
export function lineData(metric: Metric, now: FinancialTransaction[], before: FinancialTransaction[] | null, bounds: Bounds, currency: Currency, clock = Date.now()): LineChartData {
  const { count, size } = slices(bounds), start = bounds.start.getTime(), span = bounds.end.getTime() - start + 1;
  return {
    values: bucket(now, start, count, size).map((group) => measure(metric, group, currency)),
    previous: before ? bucket(before, start - span, count, size).map((group) => measure(metric, group, currency)) : [],
    labels: sliceLabels(bounds),
    end: Math.max(0, Math.min(count - 1, Math.floor((clock - start) / size))),
    open: clock < bounds.end.getTime(),
    minStep: isMoney(metric) ? 100 : 1,
    axis: (value) => (isMoney(metric) ? shortNumber(value / 100) : metric === "approval" ? Math.round(value) + "%" : shortNumber(value)),
    read: (value) => metricText(metric, value, currency),
  };
}
export const metricDelta = (metric: Metric, now: FinancialTransaction[], before: FinancialTransaction[], currency: Currency) => deltaOf(measure(metric, now, currency), measure(metric, before, currency));

export function connectionData(rows: FinancialTransaction[], currency: Currency, limit = 4): { from: ConnectionNode[]; to: ConnectionNode[]; flows: ConnectionFlow[]; empty: boolean } {
  const approved = rows.filter((row) => row.status === "approved" && row.currency === currency), value = (row: FinancialTransaction) => row.grossAmountCents ?? row.amountCents;
  const total = approved.reduce((sum, row) => sum + value(row), 0), group = (pick: (row: FinancialTransaction) => string) => {
    const map = new Map<string, number>();
    for (const row of approved) map.set(pick(row), (map.get(pick(row)) ?? 0) + value(row));
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  };
  if (!total) {
    const from = (currency === "BRL" ? ["Pix", "Cartão", "Boleto"] : ["Cartão", "Apple Pay", "Transferência"]).map((name) => ({ key: "m:" + name, name, badge: "0%", cents: 0 })), to = [1, 2, 3].map((n) => ({ key: "p:" + n, name: "Seu produto", badge: String(n), value: moneyText(0, currency), cents: 0 }));
    return { from, to, flows: from.flatMap((a) => to.map((b) => ({ from: a.key, to: b.key, cents: 0 }))), empty: true };
  }
  const fold = (list: [string, number][], other: string) => (list.length <= limit ? list : [...list.slice(0, limit - 1), [other, list.slice(limit - 1).reduce((sum, item) => sum + item[1], 0)] as [string, number]]);
  const methods = fold(group((row) => methodLabel(row.paymentMethod)), "Outras formas"), products = fold(group((row) => row.productName), "Outros produtos");
  const knownM = new Set(methods.map((item) => item[0])), knownP = new Set(products.map((item) => item[0])), flows = new Map<string, ConnectionFlow>();
  for (const row of approved) {
    const method = methodLabel(row.paymentMethod), from = "m:" + (knownM.has(method) ? method : "Outras formas"), to = "p:" + (knownP.has(row.productName) ? row.productName : "Outros produtos"), key = from + "|" + to, flow = flows.get(key) ?? { from, to, cents: 0 };
    flow.cents += value(row);
    flows.set(key, flow);
  }
  const share = (cents: number) => { const percent = (cents / total) * 100; return percent > 0 && percent < 1 ? "<1%" : Math.round(percent) + "%"; };
  return {
    from: methods.map(([name, cents]) => ({ key: "m:" + name, name, badge: share(cents), cents })),
    to: products.map(([name, cents]) => ({ key: "p:" + name, name, badge: (name.match(/[\p{L}\p{N}]/u)?.[0] ?? "P").toUpperCase(), value: moneyText(cents, currency), cents })),
    flows: [...flows.values()], empty: false,
  };
}
