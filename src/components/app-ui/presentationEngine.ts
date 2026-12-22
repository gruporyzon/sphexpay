// Regras da apresentação, sem tela: vendas iniciais, próxima venda e mira na próxima placa.
// Tudo em centavos. Nada daqui é gravado no banco, na Stripe ou em qualquer servidor.
import type { DemoCustomer, DemoTransaction } from "../../demo/types";
import type { StripeConnectFinance, StripePayout } from "../../services/stripeConnectService";
import type { SubscriptionDataset } from "../../features/subscriptions/types";
import { revenueAwards } from "../../config/revenueAwards";

export const STEPS = [2, 3, 5, 8, 10, 15, 20, 30, 45, 60, 120, 180, 300, 600] as const;
export const TARGETS = [0, 10, 20, 30, 50, 100, 200, 500] as const;
export const STARTS = [{ cents: 0, label: "Zero" }, { cents: 100_000, label: "1 mil" }, { cents: 1_000_000, label: "10 mil" }, { cents: 10_000_000, label: "100 mil" }] as const;
export const MAX_START = 10_000_000_000, MAX_ROWS = 4000, FEE = 0.035;
const DAY = 86_400_000;

export type AlertKind = "sale" | "pix" | "goal" | "payout" | "declined" | "refund" | "day";
export type AlertPlace = "toast" | "island" | "both";
export type AlertUnit = "second" | "minute" | "hour";
export type StageConfig = {
  startCents: number; step: number; exact: boolean; target: number; ticket: number; notify: boolean; island: boolean;
  amount: number; unit: AlertUnit; place: AlertPlace; kinds: Record<AlertKind, boolean>;
};
export const defaultStage: StageConfig = {
  startCents: 0, step: 4, exact: true, target: 0, ticket: 100, notify: true, island: true,
  amount: 4, unit: "minute", place: "both", kinds: { sale: true, pix: true, goal: false, payout: false, declined: false, refund: false, day: false },
};
const key = "spx-stage-config-v1";
const whole = (value: unknown, min: number, max: number, fallback: number) => (Number.isInteger(value) && (value as number) >= min && (value as number) <= max ? (value as number) : fallback);
export function cleanStage(raw: unknown): StageConfig {
  const value = (raw && typeof raw === "object" ? raw : {}) as Partial<StageConfig>, base = defaultStage;
  const flag = (item: unknown, fallback: boolean) => (typeof item === "boolean" ? item : fallback);
  return {
    startCents: whole(value.startCents, 0, MAX_START, base.startCents), step: whole(value.step, 0, STEPS.length - 1, base.step), exact: flag(value.exact, base.exact),
    target: whole(value.target, 0, TARGETS.length - 1, base.target), ticket: whole(value.ticket, 30, 300, base.ticket), notify: flag(value.notify, base.notify), island: flag(value.island, base.island),
    amount: whole(value.amount, 1, 30, base.amount), unit: ["second", "minute", "hour"].includes(value.unit as string) ? value.unit! : base.unit, place: ["toast", "island", "both"].includes(value.place as string) ? value.place! : base.place,
    kinds: Object.fromEntries(Object.keys(base.kinds).map((kind) => [kind, flag(value.kinds?.[kind as AlertKind], base.kinds[kind as AlertKind])])) as StageConfig["kinds"],
  };
}
export function readStage() { try { return cleanStage(JSON.parse(localStorage.getItem(key) || "null")); } catch { return { ...defaultStage }; } }
export function saveStage(config: StageConfig) { try { localStorage.setItem(key, JSON.stringify(config)); } catch { /* sem armazenamento */ } }

export const stageProducts = [
  { id: "stage-mentoria", name: "Mentoria script", cents: 49_700 },
  { id: "stage-ebook", name: "E-book Funil", cents: 4_790 },
  { id: "stage-curso", name: "Curso Tráfego", cents: 19_700 },
  { id: "stage-comunidade", name: "Comunidade SaaS", cents: 9_700 },
] as const;
const first = ["Ana", "Bruno", "Camila", "Diego", "Elisa", "Felipe", "Gabriela", "Henrique", "Isabela", "João", "Larissa", "Marcos", "Natália", "Otávio", "Paula", "Rafael"];
const last = ["Almeida", "Barbosa", "Cardoso", "Duarte", "Ferreira", "Gomes", "Lima", "Martins", "Nogueira", "Oliveira", "Pereira", "Ribeiro"];
const cities = ["São Paulo", "Uberlândia", "Belo Horizonte", "Curitiba", "Fortaleza", "Recife", "Porto Alegre", "Goiânia"];

let serial = 0;
export function makeRow(at: number, product: number, cents: number, random: () => number = Math.random): DemoTransaction {
  const item = stageProducts[product], pick = <T,>(list: readonly T[]) => list[Math.floor(random() * list.length)], chance = random();
  const name = pick(first) + " " + pick(last), fee = Math.round(cents * FEE), time = new Date(at).toISOString(), id = "stage-" + at.toString(36) + "-" + ++serial;
  return {
    transactionId: id, eventId: id, demo: true, source: "mode", productId: item.id, productName: item.name, productPriceCents: item.cents, buyerName: name, customerDisplayName: name,
    customerId: name.toLowerCase().replace(/[^a-z]+/g, "-"), customerEmail: "", countryCode: "BR", countryName: "Brasil", cityName: pick(cities),
    paymentMethod: chance < 0.58 ? "Pix" : chance < 0.92 ? "Cartão" : "Boleto", status: "approved", amountCents: cents, grossAmountCents: cents, discountCents: 0, feeCents: fee, netAmountCents: cents - fee, commissionCents: 0,
    currency: "BRL", occurredAt: time, createdAt: time, approvedAt: time, updatedAt: time,
  };
}

// Vendas dos últimos 7 dias que somam exatamente o valor inicial. Zero quer dizer nenhuma venda.
export function seedRows(startCents: number, now = Date.now(), random: () => number = Math.random): DemoTransaction[] {
  const target = Math.max(0, Math.min(MAX_START, Math.round(startCents))), scale = Math.max(1, Math.ceil(target / 120 / 21_000)), sales: { cents: number; product: number }[] = [];
  let missing = target;
  while (missing > 0) {
    const fits = stageProducts.map((product, index) => ({ cents: product.cents * scale, product: index })).filter((sale) => sale.cents <= missing);
    if (!fits.length || sales.length >= 400) { if (sales.length) sales[sales.length - 1].cents += missing; else sales.push({ cents: missing, product: 1 }); break; }
    const sale = fits[Math.floor(random() * fits.length)];
    sales.push({ ...sale });
    missing -= sale.cents;
  }
  const midnight = new Date(now); midnight.setHours(0, 0, 0, 0);
  const today = Math.max(1, now - midnight.getTime() - 60_000);
  return sales.map((sale) => {
    const day = Math.floor(random() * 7), at = day ? midnight.getTime() - day * DAY + Math.floor(random() * (DAY - 1)) : midnight.getTime() + Math.floor(random() * today);
    return makeRow(Math.min(at, now), sale.product, sale.cents, random);
  }).sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
}

export const totalCents = (rows: DemoTransaction[]) => rows.reduce((sum, row) => sum + (row.status === "approved" ? row.amountCents : 0), 0);
export const netCents = (rows: DemoTransaction[]) => rows.reduce((sum, row) => sum + (row.status === "approved" ? row.netAmountCents : 0), 0);

// As próximas N vendas somam exatamente o que falta para a próxima placa.
export function aimQueue(sales: number, soldCents: number, random: () => number = Math.random): number[] {
  const award = revenueAwards.find((item) => item.target * 100 > soldCents);
  if (!sales || !award) return [];
  const missing = award.target * 100 - soldCents, weights = Array.from({ length: sales }, () => 0.7 + random() * 0.6), sum = weights.reduce((a, b) => a + b, 0);
  if (missing < sales) return [missing];
  let left = missing;
  return weights.map((weight, index) => {
    const reserve = sales - index - 1, cents = index === sales - 1 ? left : Math.max(1, Math.min(left - reserve, Math.floor((missing * weight) / sum / 100) * 100 || 1));
    left -= cents;
    return cents;
  });
}
export function nextSale(config: StageConfig, queue: number[], now = Date.now(), random: () => number = Math.random) {
  const product = Math.floor(random() * stageProducts.length), price = Math.max(990, Math.round((stageProducts[product].cents * config.ticket) / 1000) * 10);
  return { row: makeRow(now, product, queue.length ? queue[0] : price, random), queue: queue.slice(1) };
}
export const saleDelay = (config: StageConfig, random: () => number = Math.random) => STEPS[config.step] * 1000 * (config.exact ? 1 : 0.55 + random() * 0.9);
export const alertDelay = (config: StageConfig) => ({ second: 1000, minute: 60_000, hour: 3_600_000 })[config.unit] / Math.max(1, config.amount);
export const stepLabel = (step: number) => { const seconds = STEPS[step]; return seconds < 60 ? seconds + " segundos" : seconds === 60 ? "1 minuto" : seconds / 60 + " minutos"; };

export type StageWithdrawal = { id: string; cents: number; at: number };
export const stageBalance = (rows: DemoTransaction[], withdrawals: StageWithdrawal[]) => Math.max(0, netCents(rows) - withdrawals.reduce((sum, item) => sum + item.cents, 0));
export function stageFinance(rows: DemoTransaction[], withdrawals: StageWithdrawal[]): StripeConnectFinance {
  const payouts: StripePayout[] = withdrawals.map((item) => ({ id: item.id, amountCents: item.cents, currency: "BRL", status: "paid", automatic: false, createdAt: new Date(item.at).toISOString(), arrivalDate: new Date(item.at).toISOString(), failureMessage: null, destination: null }));
  return {
    mode: "live", connected: true, payoutsEnabled: true, balance: { available: [{ amountCents: stageBalance(rows, withdrawals), currency: "BRL" }], pending: [{ amountCents: 0, currency: "BRL" }] },
    schedule: { interval: "daily", delayDays: 2, weeklyAnchor: null, monthlyAnchor: null }, payouts, platformFeeBps: Math.round(FEE * 10_000), methods: { card: true, pix: true, boleto: true },
  };
}
export function stageSubscriptions(rows: DemoTransaction[]): SubscriptionDataset {
  return {
    items: rows.filter((row) => row.productId === "stage-comunidade").slice(0, 500).map((row) => ({
      id: "sub-" + row.transactionId, customerId: null, customerName: row.buyerName ?? "Cliente", customerEmail: null, productId: row.productId, productName: row.productName, status: "active", createdAt: row.occurredAt,
      currentPeriodEnd: new Date(Date.parse(row.occurredAt) + 30 * DAY).toISOString(), cancelledAt: null, statusChangedAt: row.occurredAt, amountCents: row.amountCents, currency: "BRL", billingInterval: "month", cycles: 1,
    })),
    products: [{ id: "stage-comunidade", name: "Comunidade SaaS" }], truncated: false,
  };
}
export function stageCustomers(rows: DemoTransaction[]): DemoCustomer[] {
  const people = new Map<string, DemoCustomer>();
  for (const row of rows) {
    const person = people.get(row.customerId) ?? { id: row.customerId, name: row.customerDisplayName, email: row.customerEmail, purchases: 0, totalCentsByCurrency: {}, lastOrderAt: row.createdAt, lastProduct: row.productName, countryName: row.countryName, cityName: row.cityName };
    person.purchases++;
    person.totalCentsByCurrency.BRL = (person.totalCentsByCurrency.BRL ?? 0) + row.amountCents;
    if (row.createdAt > person.lastOrderAt) { person.lastOrderAt = row.createdAt; person.lastProduct = row.productName; }
    people.set(row.customerId, person);
  }
  return [...people.values()].sort((a, b) => b.lastOrderAt.localeCompare(a.lastOrderAt));
}
