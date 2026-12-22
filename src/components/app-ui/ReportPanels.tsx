import { Bars, ShareList } from "./Bars";
import { Segments, moneyText } from "./parts";
import type { Breakdown, RevenuePoint, TransactionSummary } from "../../features/finance/financeSummary";

type View = "revenue" | "sales";
const views: { value: View; label: string }[] = [{ value: "revenue", label: "Faturamento" }, { value: "sales", label: "Vendas" }];
export function ReportPanels({ series, products, methods, summary, view, setView }: { series: RevenuePoint[]; products: Breakdown[]; methods: Breakdown[]; summary: TransactionSummary; view: View; setView: (view: View) => void }) {
  const money = view === "revenue";
  return (
    <div className="ax-split">
      <section className="ax-dark ax-bars-panel">
        <header className="ax-panel-head"><h2>{money ? "Faturamento no período" : "Vendas no período"}</h2><Segments label="Métrica do gráfico" options={views} value={view} onChange={setView} /></header>
        <Bars label={money ? "Faturamento por data" : "Vendas por data"} values={series.map((point) => (money ? point.revenueCents : point.sales))} labels={series.map((point) => point.label)} read={(value) => (money ? moneyText(value) : value + (value === 1 ? " venda" : " vendas"))} />
      </section>
      <section className="ax-card ax-report-side">
        <h2>Formas de pagamento</h2>
        {methods.length ? <ShareList items={methods.map((item) => ({ label: item.label, value: Math.round(item.share) + "%", share: item.share }))} /> : <p className="ax-hint">Nenhuma venda aprovada no período.</p>}
        <h2>Mais vendidos</h2>
        {products.length ? <ShareList items={products.map((item) => ({ label: item.label, value: moneyText(item.revenueCents), share: item.share }))} /> : <p className="ax-hint">Seus produtos aparecem aqui conforme vendem.</p>}
        <dl><div><dt>Contestações</dt><dd>{summary.chargebackCount}</dd></div><div><dt>Valor reembolsado</dt><dd>{moneyText(summary.refundedCents)}</dd></div><div><dt>Pendentes</dt><dd>{summary.pendingCount}</dd></div></dl>
      </section>
    </div>
  );
}
