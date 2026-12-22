// Enquanto a apresentação existe, todos os módulos leem as vendas dela; ao sair, voltam sozinhos aos dados reais.
import { useMemo, type PropsWithChildren } from "react";
import { DashboardDataContext, useDashboardData } from "../../providers/DashboardDataProvider";
import { periodBounds, previousPeriodBounds, type Currency, type ExchangeRate } from "../../lib/dashboardFinance";
import { demoExchangeRates } from "../../demo/demoSimulationEngine";
import type { PeriodFilter } from "../../types";
import type { LiquidSnapshot } from "../liquid/useRealLiquidData";
import { useStage } from "./presentationStore";
import { stageCustomers, stageFinance, stageSubscriptions, totalCents } from "./presentationEngine";

export function PresentationProvider({ children }: PropsWithChildren) {
  const real = useDashboardData(), staged = useStage((state) => state.staged), rows = useStage((state) => state.rows), withdrawals = useStage((state) => state.withdrawals);
  const value = useMemo(() => (!staged ? real : {
    ...real, active: true, ledger: rows, customers: stageCustomers(rows), finance: stageFinance(rows, withdrawals), subscriptions: stageSubscriptions(rows), revenueCents: totalCents(rows),
    approvedCount: rows.length, eventCount: rows.length, sessionVolumeCents: totalCents(rows),
  }), [real, staged, rows, withdrawals]);
  return <DashboardDataContext.Provider value={value}>{children}</DashboardDataContext.Provider>;
}

const currencies: Currency[] = ["BRL", "USD", "EUR"];
const rates: ExchangeRate[] = currencies.flatMap((baseCurrency) => currencies.filter((quote) => quote !== baseCurrency).map((quoteCurrency) => ({ baseCurrency, quoteCurrency, rate: demoExchangeRates[quoteCurrency] / demoExchangeRates[baseCurrency], source: "Cotação de referência", observedAt: new Date().toISOString() })));
export function useStageSnapshot(period: PeriodFilter): LiquidSnapshot | null {
  const staged = useStage((state) => state.staged), rows = useStage((state) => state.rows), withdrawals = useStage((state) => state.withdrawals);
  return useMemo(() => {
    if (!staged) return null;
    const now = new Date(), between = ({ start, end }: { start: Date; end: Date }) => rows.filter((row) => { const at = Date.parse(row.occurredAt); return at >= start.getTime() && at <= end.getTime(); });
    return {
      data: {
        sales: { status: "ready", value: { current: between(periodBounds(period, now)), previous: between(previousPeriodBounds(period, now)), today: between(periodBounds({ preset: "today" }, now)), sinceVisit: [] } },
        rates: { status: "ready", value: rates }, products: { status: "ready", value: [] }, finance: { status: "ready", value: stageFinance(rows, withdrawals) },
        subscriptions: { status: "ready", value: stageSubscriptions(rows) }, tax: { status: "ready", value: { regime: "simples", reserveBps: 600 } },
      },
      refresh: () => {},
    };
  }, [staged, rows, withdrawals, period]);
}
