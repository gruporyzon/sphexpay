// A apresentação no formato que os módulos do painel já leem. As contas ficam em src/shared/stage, as mesmas do app do iPhone.
// Nada daqui vira venda no banco ou na Stripe: a conta guarda só os ajustes e a semente.
import type { DemoCustomer, DemoTransaction } from "../../demo/types";
import type { StripeConnectFinance, StripePayout } from "../../services/stripeConnectService";
import type { SubscriptionDataset } from "../../features/subscriptions/types";
import { TAXA, saldo, type Metodo, type Moeda, type Saque, type Sessao, type Venda } from "../../shared/stage/timeline";

const DAY = 86_400_000;
const methods: Record<Metodo, string> = { pix: "Pix", cartao: "Cartão", boleto: "Boleto", apple: "Apple Pay", transf: "Transferência" };
export const methodName = (method: Metodo) => methods[method];
export const receives: Record<Moeda, string> = { BRL: "Pix, cartão, Apple Pay e boleto", EUR: "Cartão, Apple Pay e transferência", USD: "Cartão, Apple Pay e transferência" };
export const symbols: Record<Moeda, string> = { BRL: "R$", EUR: "€", USD: "US$" };

export function toRow(sale: Venda, session: Sessao): DemoTransaction {
  const product = session.prod[sale.p], time = new Date(sale.t).toISOString();
  return {
    transactionId: sale.id, eventId: sale.id, demo: true, source: "mode", productId: product.id, productName: product.n, productPriceCents: product.c, buyerName: sale.n, customerDisplayName: sale.n,
    customerId: sale.n.toLowerCase().replace(/[^a-z]+/g, "-"), customerEmail: "", countryCode: sale.cid[1], countryName: sale.cid[2], cityName: sale.cid[0],
    paymentMethod: methods[sale.m], status: sale.status ?? "approved", amountCents: sale.c, grossAmountCents: sale.c, discountCents: 0, feeCents: sale.tx, netAmountCents: sale.liq, commissionCents: 0,
    currency: session.moeda, occurredAt: time, createdAt: time, ...(sale.status !== "declined" ? { approvedAt: time } : {}), ...(sale.status === "refunded" ? { refundedAt: time } : {}), updatedAt: time,
  };
}
export const totalCents = (rows: DemoTransaction[]) => rows.reduce((sum, row) => sum + (row.status === "approved" ? row.amountCents : 0), 0);

export function stageFinance(sales: Venda[], withdrawals: Saque[], currency: Moeda, now = Date.now()): StripeConnectFinance {
  const { livre, preso } = saldo(sales, withdrawals, now);
  const payouts: StripePayout[] = withdrawals.map((item) => ({ id: item.id, amountCents: item.c, currency, status: "paid", automatic: false, createdAt: new Date(item.t).toISOString(), arrivalDate: new Date(item.t).toISOString(), failureMessage: null, destination: null }));
  return {
    mode: "live", connected: true, payoutsEnabled: true, balance: { available: [{ amountCents: livre, currency }], pending: [{ amountCents: preso, currency }] },
    schedule: { interval: "daily", delayDays: 2, weeklyAnchor: null, monthlyAnchor: null }, payouts, platformFeeBps: Math.round(TAXA * 10_000), methods: { card: true, pix: currency === "BRL", boleto: currency === "BRL" },
  };
}
const recurring = /assinatura|comunidade|clube|plano|mensal|membership|subscription/i;
export function stageSubscriptions(rows: DemoTransaction[]): SubscriptionDataset {
  const list = rows.filter((row) => row.status === "approved" && recurring.test(row.productName)).slice(0, 500);
  return {
    items: list.map((row) => ({
      id: "sub-" + row.transactionId, customerId: null, customerName: row.buyerName ?? "Cliente", customerEmail: null, productId: row.productId, productName: row.productName, status: "active", createdAt: row.occurredAt,
      currentPeriodEnd: new Date(Date.parse(row.occurredAt) + 30 * DAY).toISOString(), cancelledAt: null, statusChangedAt: row.occurredAt, amountCents: row.amountCents, currency: row.currency, billingInterval: "month", cycles: 1,
    })),
    products: [...new Map(list.map((row) => [row.productName, { id: String(row.productId), name: row.productName }])).values()], truncated: false,
  };
}
export function stageCustomers(rows: DemoTransaction[]): DemoCustomer[] {
  const people = new Map<string, DemoCustomer>();
  for (const row of rows) {
    if (row.status !== "approved") continue;
    const person = people.get(row.customerId) ?? { id: row.customerId, name: row.customerDisplayName, email: row.customerEmail, purchases: 0, totalCentsByCurrency: {}, lastOrderAt: row.createdAt, lastProduct: row.productName, countryName: row.countryName, cityName: row.cityName };
    person.purchases++;
    person.totalCentsByCurrency[row.currency] = (person.totalCentsByCurrency[row.currency] ?? 0) + row.amountCents;
    if (row.createdAt > person.lastOrderAt) { person.lastOrderAt = row.createdAt; person.lastProduct = row.productName; }
    people.set(row.customerId, person);
  }
  return [...people.values()].sort((a, b) => b.lastOrderAt.localeCompare(a.lastOrderAt));
}
