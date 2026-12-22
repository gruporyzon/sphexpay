// Painel preto do gráfico, com as medidas em cima, e painel das conexões. Usados no Dashboard e em Vendas.
import { useMemo, useState, type ReactNode } from "react";
import type { Currency, FinancialTransaction } from "../../lib/dashboardFinance";
import { LineChart } from "./LineChart";
import { Connections } from "./Connections";
import { Delta, Money, Count } from "./parts";
import { connectionData, lineData, measure, metricDelta, metricLabel, type Bounds, type Metric } from "./salesData";

type Rows = { now: FinancialTransaction[]; before: FinancialTransaction[] };
export function SalesChartPanel({ now, before, bounds, currency, title, periodText, metrics = ["gross", "count", "ticket", "net"], action }: Rows & { bounds: Bounds; currency: Currency; title: string; periodText: string; metrics?: Metric[]; action?: ReactNode }) {
  const [metric, setMetric] = useState<Metric>(metrics[0]);
  const data = useMemo(() => lineData(metric, now, before, bounds, currency), [metric, now, before, bounds, currency]);
  const values = useMemo(() => metrics.map((item) => ({ item, value: measure(item, now, currency), delta: metricDelta(item, now, before, currency) })), [metrics, now, before, currency]);
  return (
    <section className="ax-dark ax-chart-panel" aria-label={title}>
      <header className="ax-panel-head"><h2>{title}</h2>{action}</header>
      <div className="ax-metrics" role="group" aria-label="Medida do gráfico">
        {values.map(({ item, value, delta }) => (
          <button type="button" key={item} aria-pressed={metric === item} onClick={() => setMetric(item)}>
            <span>{metricLabel[item]}</span>
            <b>{item === "count" ? <Count value={value} /> : item === "approval" ? <Count value={Math.round(value)} format={(n) => n + "%"} /> : <Money cents={value} currency={currency} />}</b>
            <Delta value={delta} />
          </button>
        ))}
      </div>
      <LineChart data={data} label={metricLabel[metric]} />
      <footer className="ax-legend"><span><i />{periodText}</span><span><i className="is-before" />Período anterior</span></footer>
    </section>
  );
}
export function ConnectionsPanel({ rows, currency, periodText, action }: { rows: FinancialTransaction[]; currency: Currency; periodText: string; action?: ReactNode }) {
  const data = useMemo(() => connectionData(rows, currency), [rows, currency]), total = measure("gross", rows, currency), count = measure("count", rows, currency);
  return (
    <section className="ax-dark ax-flow-panel" aria-label="De onde vem e para onde vai cada venda">
      <header className="ax-panel-head"><h2>Transações</h2>{action}</header>
      <dl className="ax-flow-total"><div><dt>{periodText}</dt><dd><Money cents={total} currency={currency} /></dd></div><div><dt>Vendas</dt><dd><Count value={count} /></dd></div></dl>
      <Connections {...data} />
      {data.empty && <p className="ax-flow-note">Quando você vender, as linhas mostram de qual pagamento vem cada produto.</p>}
    </section>
  );
}
