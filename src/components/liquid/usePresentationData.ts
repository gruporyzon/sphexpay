// Dados da apresentação privada: o mesmo formato que o painel real consome,
// gerados a partir das configurações em Configurações > Apresentação.
// Nada é gravado no banco nem enviado à Stripe; tudo vive só nesta aba.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { LiquidSnapshot } from "./useRealLiquidData";
import { createPresentationEvent, createPresentationLedger, eventFromRow, readPresentation, targetMetrics, type PresentationEvent } from "./presentationScenario";
import { demoExchangeRates, createSeededGenerator } from "../../demo/demoSimulationEngine";
import { periodBounds, previousPeriodBounds, type Currency, type ExchangeRate, type FinancialTransaction } from "../../lib/dashboardFinance";
import type { StripeConnectFinance } from "../../services/stripeConnectService";
import type { SubscriptionDataset, SubscriptionRecord } from "../../features/subscriptions/types";
import type { PeriodFilter } from "../../types";
import { PRIMARY_CURRENCY } from "../../features/finance/financeSummary";

const currencies: Currency[] = ["BRL", "USD", "EUR"];
const rates: ExchangeRate[] = currencies.flatMap((baseCurrency) => currencies.filter((quote) => quote !== baseCurrency).map((quoteCurrency) => ({
  baseCurrency, quoteCurrency, rate: demoExchangeRates[quoteCurrency] / demoExchangeRates[baseCurrency], source: "Cotação de referência", observedAt: new Date().toISOString(),
})));
const firstNames = ["Ana", "Bruno", "Camila", "Diego", "Elisa", "Felipe", "Gabriela", "Henrique", "Isabela", "João", "Larissa", "Marcos", "Natália", "Otávio", "Paula", "Rafael", "Sofia", "Thiago", "Vanessa", "Yuri"];
const lastNames = ["Almeida", "Barbosa", "Cardoso", "Duarte", "Ferreira", "Gomes", "Lima", "Martins", "Nogueira", "Oliveira", "Pereira", "Ribeiro", "Santos", "Teixeira", "Vieira"];

function buyer(seed: number) {
  const random = createSeededGenerator(seed);
  return `${firstNames[Math.floor(random() * firstNames.length)]} ${lastNames[Math.floor(random() * lastNames.length)]}`;
}
const withNames = (rows: FinancialTransaction[]) => rows.map((row, index) => ({ ...row, buyerName: buyer(index * 7919 + row.amountCents) }));

function buildFinance(rows: FinancialTransaction[], feeBps: number, now: number): StripeConnectFinance {
  const approved = rows.filter((row) => row.status === "approved");
  const sumNet = (from: number, to: number) => approved.filter((row) => { const at = Date.parse(row.occurredAt); return at >= from && at < to; }).reduce((sum, row) => sum + (row.netAmountCents ?? row.amountCents), 0);
  const day = 86400000;
  const pending = sumNet(now - 2 * day, now + 1);
  const available = Math.round(sumNet(now - 9 * day, now - 2 * day) * 0.38);
  const payouts = Array.from({ length: 6 }, (_, index) => {
    const end = now - (index + 1) * 7 * day;
    return {
      id: `po_${index}`,
      amountCents: Math.max(0, sumNet(end - 7 * day, end)),
      currency: PRIMARY_CURRENCY,
      status: "paid" as const,
      automatic: true,
      createdAt: new Date(end).toISOString(),
      arrivalDate: new Date(end + day).toISOString(),
      failureMessage: null,
      destination: { bankName: "Banco do Brasil", last4: "4021" },
    };
  }).filter((payout) => payout.amountCents > 0);
  return {
    mode: "live",
    connected: true,
    payoutsEnabled: true,
    balance: { available: [{ amountCents: available, currency: PRIMARY_CURRENCY }], pending: [{ amountCents: pending, currency: PRIMARY_CURRENCY }] },
    schedule: { interval: "weekly", delayDays: 2, weeklyAnchor: "monday", monthlyAnchor: null },
    payouts,
    platformFeeBps: feeBps,
    methods: { card: true, pix: true, boleto: true },
  };
}

function buildSubscriptions(rows: FinancialTransaction[], ticket: number, now: number): SubscriptionDataset {
  const recurring = rows.filter((row) => row.status === "approved" && row.paymentMethod === "Assinatura").slice(0, 400);
  const items: SubscriptionRecord[] = recurring.map((row, index) => {
    const random = createSeededGenerator(index * 131 + 7);
    const status = random() < 0.06 ? "past_due" : random() < 0.04 ? "cancelled" : "active";
    return {
      id: `sub_${index}`,
      customerId: null,
      customerName: row.buyerName ?? "Cliente",
      customerEmail: null,
      productId: row.productId ?? null,
      productName: row.productName,
      status,
      createdAt: row.occurredAt,
      currentPeriodEnd: new Date(now + Math.floor(random() * 30) * 86400000).toISOString(),
      cancelledAt: status === "cancelled" ? row.occurredAt : null,
      statusChangedAt: row.occurredAt,
      amountCents: Math.max(990, Math.round(Math.min(row.amountCents, ticket) * 0.6)),
      currency: "BRL",
      billingInterval: "month",
      cycles: 1 + Math.floor(random() * 11),
    };
  });
  return { items, products: [], truncated: false };
}

export function usePresentationData(enabled: boolean, period: PeriodFilter) {
  const [config] = useState(readPresentation);
  const seed = useRef(Date.now());
  const [ledger, setLedger] = useState<FinancialTransaction[]>(() => (enabled ? withNames(createPresentationLedger(config, seed.current)) : []));
  const [event, setEvent] = useState<PresentationEvent | null>(null);
  const [visible, setVisible] = useState(() => !document.hidden);
  const counter = useRef(0);
  const closeEvent = useCallback(() => setEvent(null), []);

  useEffect(() => {
    if (enabled && !ledger.length) setLedger(withNames(createPresentationLedger(config, seed.current)));
  }, [enabled, ledger.length, config]);
  useEffect(() => {
    const sync = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);
  useEffect(() => {
    if (!enabled || !config.live || !visible) return;
    const timer = setInterval(() => {
      if (counter.current >= 1000) { clearInterval(timer); return; }
      const index = counter.current++;
      const sale = { ...createPresentationEvent(config, index, seed.current + 1000000), buyerName: buyer(index * 104729 + 3) };
      setLedger((rows) => [sale, ...rows]);
      if ((config.notifications && sale.status === "approved") || (config.notifyDeclined && sale.status === "declined")) setEvent(eventFromRow(sale));
    }, config.interval * 1000);
    return () => clearInterval(timer);
  }, [enabled, config, visible]);

  const snapshot = useMemo<LiquidSnapshot | null>(() => {
    if (!enabled) return null;
    const now = new Date(), current = periodBounds(period, now), previous = previousPeriodBounds(period, now), today = periodBounds({ preset: "today" }, now);
    const between = (start: Date, end: Date) => ledger.filter((row) => { const at = Date.parse(row.occurredAt); return at >= start.getTime() && at <= end.getTime(); });
    const metrics = targetMetrics(config);
    return {
      data: {
        sales: { status: "ready", value: { current: between(current.start, current.end), previous: between(previous.start, previous.end), today: between(today.start, today.end), sinceVisit: [] } },
        rates: { status: "ready", value: rates },
        products: { status: "ready", value: [] },
        finance: { status: "ready", value: buildFinance(ledger, Math.round(config.fee * 100), now.getTime()) },
        subscriptions: { status: "ready", value: buildSubscriptions(ledger, metrics.ticket, now.getTime()) },
        tax: { status: "ready", value: { regime: "simples", reserveBps: 600 } },
      },
      refresh: () => {},
    };
  }, [enabled, ledger, period, config]);

  const todayCents = useMemo(() => {
    if (!enabled) return 0;
    const start = periodBounds({ preset: "today" }).start.getTime();
    return ledger.filter((row) => row.status === "approved" && Date.parse(row.occurredAt) >= start).reduce((sum, row) => sum + (row.grossAmountCents ?? row.amountCents), 0);
  }, [enabled, ledger]);

  return { snapshot, event, closeEvent, todayCents };
}
