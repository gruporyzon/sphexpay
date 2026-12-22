// Enquanto a apresentação existe, todos os módulos leem as vendas dela; ao sair, voltam sozinhos aos dados reais.
import { useEffect, useMemo, type PropsWithChildren } from "react";
import { DashboardDataContext, useDashboardData } from "../../providers/DashboardDataProvider";
import { periodBounds, previousPeriodBounds, type Currency, type ExchangeRate } from "../../lib/dashboardFinance";
import { setPanelCurrency } from "../../lib/panelCurrency";
import { COTACAO, type Moeda, type Sessao } from "../../shared/stage/timeline";
import type { PeriodFilter } from "../../types";
import type { LiquidSnapshot } from "../liquid/useRealLiquidData";
import { useStage } from "./presentationStore";
import { stageCustomers, stageFinance, stageSubscriptions } from "./presentationEngine";

export function PresentationProvider({ children }: PropsWithChildren) {
  const real = useDashboardData(), staged = useStage((state) => state.staged), session = useStage((state) => state.session), sales = useStage((state) => state.sales), rows = useStage((state) => state.rows), soldBrl = useStage((state) => state.soldBrl);
  // Os módulos abaixo somam na moeda que a apresentação recebe; ao sair, voltam ao real.
  const currency: Currency = staged && session ? session.moeda : "BRL";
  setPanelCurrency(currency);
  useEffect(() => { setPanelCurrency(currency); return () => setPanelCurrency("BRL"); }, [currency]);
  const value = useMemo(() => (!staged || !session ? real : {
    ...real, active: true, ledger: rows, customers: stageCustomers(rows), finance: stageFinance(sales, session.saques, session.moeda), subscriptions: stageSubscriptions(rows), revenueCents: soldBrl,
    approvedCount: rows.filter(row => row.status === "approved").length, eventCount: rows.length, sessionVolumeCents: soldBrl,
  }), [real, staged, session, sales, rows, soldBrl]);
  return <DashboardDataContext.Provider value={value}>{children}</DashboardDataContext.Provider>;
}

/** Moeda que a apresentação recebe, ou null fora dela. */
export const useStageCurrency = () => useStage((state) => (state.staged && state.session ? state.session.moeda : null));
const currencies: Currency[] = ["BRL", "USD", "EUR"];
/** Cotações da apresentação: a mesma que a sessão guardou ao começar, para site e app somarem igual. */
export function stageRates(session: Sessao, live: Partial<Record<Moeda, number>>): ExchangeRate[] {
  const brl = { ...COTACAO, ...live, BRL: 1, [session.moeda]: session.taxa } as Record<Moeda, number>;
  return currencies.flatMap((baseCurrency) => currencies.filter((quote) => quote !== baseCurrency).map((quoteCurrency) => ({ baseCurrency, quoteCurrency, rate: brl[baseCurrency] / brl[quoteCurrency], source: "Cotação de referência", observedAt: new Date().toISOString() })));
}
export function useStageSnapshot(period: PeriodFilter): LiquidSnapshot | null {
  const session = useStage((state) => (state.staged ? state.session : null)), rows = useStage((state) => state.rows), sales = useStage((state) => state.sales), live = useStage((state) => state.rates);
  return useMemo(() => {
    if (!session) return null;
    const now = new Date(), between = ({ start, end }: { start: Date; end: Date }) => rows.filter((row) => { const at = Date.parse(row.occurredAt); return at >= start.getTime() && at <= end.getTime(); });
    return {
      data: {
        sales: { status: "ready", value: { current: between(periodBounds(period, now)), previous: between(previousPeriodBounds(period, now)), today: between(periodBounds({ preset: "today" }, now)), sinceVisit: [] } },
        rates: { status: "ready", value: stageRates(session, live) }, products: { status: "ready", value: [] }, finance: { status: "ready", value: stageFinance(sales, session.saques, session.moeda) },
        subscriptions: { status: "ready", value: stageSubscriptions(rows) }, tax: { status: "ready", value: { regime: "simples", reserveBps: 600 } },
      },
      refresh: () => {},
    };
  }, [session, rows, sales, live, period]);
}
