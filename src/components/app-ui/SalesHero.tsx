// Topo de Vendas: gráfico do período e conexões entre forma de pagamento e produto.
import { useMemo } from "react";
import type { PeriodFilter } from "../../types";
import { periodBounds, type Currency, type ExchangeRate, type FinancialTransaction } from "../../lib/dashboardFinance";
import { ConnectionsPanel, SalesChartPanel } from "./SalesPanels";
import { inCurrency, type Metric } from "./salesData";

const names: Record<string, string> = { today: "Hoje", yesterday: "Ontem", "7d": "Últimos 7 dias", "30d": "Últimos 30 dias", "90d": "Últimos 90 dias", month: "Este mês", lastMonth: "Mês passado", custom: "Período escolhido" };
const metrics: Metric[] = ["gross", "count", "ticket", "approval"];
export function SalesHero({ sales, previous, period, currency, rates, loading }: { sales: FinancialTransaction[]; previous: FinancialTransaction[]; period: PeriodFilter; currency: Currency; rates: ExchangeRate[]; loading: boolean }) {
  const now = useMemo(() => inCurrency(sales, currency, rates), [sales, currency, rates]), before = useMemo(() => inCurrency(previous, currency, rates), [previous, currency, rates]), bounds = useMemo(() => periodBounds(period), [period]);
  if (loading && !sales.length) return <div className="ax-split"><div className="ax-dark ax-chart-panel ax-wait" /><div className="ax-dark ax-flow-panel ax-wait" /></div>;
  // Sem cotação para somar as moedas, a lista abaixo continua mostrando cada venda no valor original.
  if (!now || !before) return null;
  const text = names[period.preset] ?? "Período escolhido";
  return <div className="ax-split"><SalesChartPanel now={now} before={before} bounds={bounds} currency={currency} title="Movimento" periodText={text} metrics={metrics} /><ConnectionsPanel rows={now} currency={currency} periodText={text} /></div>;
}
