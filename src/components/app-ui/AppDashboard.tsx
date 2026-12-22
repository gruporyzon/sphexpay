// Visão geral no desenho do app: carteira com luz, números, gráfico de duas linhas, conexões e últimas vendas.
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ArrowRight, Barcode, CalendarDays, ChartNoAxesColumn, CircleDollarSign, CreditCard, Landmark, QrCode, Smartphone, RefreshCw, ReceiptText } from "lucide-react";
import { GlassSelect } from "../liquid/GlassSelect";
import { ready, type LiquidSnapshot } from "../liquid/useRealLiquidData";
import { periodBounds, type Currency, type FinancialTransaction } from "../../lib/dashboardFinance";
import { balanceFor, methodLabel } from "../../features/finance/financeSummary";
import { monthlyRecurringCents } from "../../features/subscriptions/subscriptionService";
import { summarizeTaxReserve } from "../../features/finance/taxService";
import type { PeriodFilter } from "../../types";
import { uiLocale } from "../../i18n/localeStore";
import { Count, Delta, Money, Tile, moneyText } from "./parts";
import { Wallet, BrandMark } from "./Wallet";
import { ConnectionsPanel, SalesChartPanel } from "./SalesPanels";
import { useStageCurrency } from "./PresentationProvider";
import { inCurrency, measure, metricDelta, type Metric } from "./salesData";

const periods = [{ value: "today", label: "Hoje" }, { value: "7d", label: "Últimos 7 dias" }, { value: "30d", label: "Últimos 30 dias" }, { value: "90d", label: "Últimos 90 dias" }] as const;
const currencies = [{ value: "BRL", label: "BRL · Real" }, { value: "USD", label: "USD · Dólar" }, { value: "EUR", label: "EUR · Euro" }] as const;
const statuses: Record<FinancialTransaction["status"], string> = { approved: "Paga", pending: "Pendente", declined: "Recusada", refunded: "Estornada", chargeback: "Contestada" };
const chartMetrics: Metric[] = ["gross", "count", "ticket", "fees"];
const greeting = () => { const hour = new Date().getHours(); return hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite"; };
export function MethodIcon({ method, size = 19 }: { method: string; size?: number }) {
  const name = methodLabel(method);
  return name === "Pix" ? <QrCode size={size} /> : name === "Boleto" ? <Barcode size={size} /> : name === "Apple Pay" ? <Smartphone size={size} /> : name === "Transferência" ? <Landmark size={size} /> : <CreditCard size={size} />;
}

type Props = { name: string; snapshot: LiquidSnapshot; period: PeriodFilter; setPeriod: (period: PeriodFilter) => void; canFinance: boolean; canSubscriptions: boolean; canReports: boolean; canCharge: boolean; onAction: (name: string) => void; staged: boolean };
export function AppDashboard({ name, snapshot, period, setPeriod, canFinance, canSubscriptions, canReports, canCharge, onAction, staged }: Props) {
  const { data, refresh } = snapshot, stageCurrency = useStageCurrency(), [currency, setCurrency] = useState<Currency>(stageCurrency ?? "BRL"), [product, setProduct] = useState("");
  useEffect(() => setCurrency(stageCurrency ?? "BRL"), [stageCurrency]);
  const sales = ready(data.sales), finance = ready(data.finance), subscriptions = ready(data.subscriptions), tax = ready(data.tax), rates = ready(data.rates), catalog = ready(data.products);
  const products = useMemo(() => {
    const map = new Map((catalog ?? []).map((item) => [item.id, item.name]));
    for (const row of [...(sales?.current ?? []), ...(sales?.previous ?? [])]) if (row.productId) map.set(row.productId, row.productName);
    return map;
  }, [catalog, sales]);
  const rows = useMemo(() => {
    if (!sales) return null;
    const valid = (rates ?? []).filter((rate) => Number.isFinite(rate.rate) && rate.rate > 0), own = (list: FinancialTransaction[]) => list.filter((row) => !product || row.productId === product);
    const now = inCurrency(own(sales.current), currency, valid), before = inCurrency(own(sales.previous), currency, valid);
    return now && before ? { now, before } : null;
  }, [sales, rates, currency, product]);
  const bounds = useMemo(() => periodBounds(period), [period]);
  const periodText = periods.find((item) => item.value === period.preset)?.label ?? "Período escolhido";
  const loading = data.sales.status === "loading" || Boolean(sales && !rates && data.rates.status === "loading");
  const live = finance?.mode === "live" && finance.connected;
  const balance = live ? balanceFor(finance.balance.available, currency) : null, pending = live ? balanceFor(finance.balance.pending, currency) : null;
  const note = data.finance.status === "loading" ? "Consultando o saldo" : data.finance.status === "error" ? "Não foi possível consultar o saldo" : live ? "Disponível para repasse" : finance?.mode === "test" ? "Ambiente de teste" : "Conecte sua conta de pagamentos";
  const recent = useMemo(() => (sales?.current ?? []).filter((row) => !product || row.productId === product).slice(0, 6), [sales, product]);
  const activeSubscriptions = subscriptions && !subscriptions.truncated ? subscriptions.items.filter((item) => !product || item.productId === product) : null;
  const reserve = sales && tax ? summarizeTaxReserve(sales.current.filter((row) => !product || row.productId === product), tax.reserveBps).reserveCents : null;
  const tile = (metric: Metric) => <><span>{periodText}</span> <Delta value={metricDelta(metric, rows!.now, rows!.before, currency)} /></>;
  return (
    <div className="spx-content ax-page ax-dashboard w-full">
      <header className="ax-page-head">
        <div><h1>Visão geral</h1><p><span>{greeting()}, {name}.</span> Veja sua atividade</p></div>
        <div className="ax-filters">
          <GlassSelect label="Período" className="spx-chip spx-period-filter" options={periods} value={period.preset as (typeof periods)[number]["value"]} onChange={(value) => setPeriod({ preset: value })} icon={<CalendarDays size={16} />} />
          <GlassSelect label="Moeda" className="spx-chip spx-currency-filter" options={currencies} value={currency} onChange={setCurrency} icon={<CircleDollarSign size={16} />} />
          <GlassSelect label="Produto" className="spx-chip spx-real-product-filter" options={[{ value: "", label: "Todos os produtos" }, ...Array.from(products, ([value, label]) => ({ value, label }))]} value={product} onChange={setProduct} />
          {!staged && <button type="button" className="spx-chip spx-refresh-filter" onClick={refresh} aria-label="Atualizar indicadores"><RefreshCw size={16} /></button>}
        </div>
      </header>
      <div className="ax-dash-grid">
        {canFinance && <Wallet cents={balance} currency={currency} note={note} onOpen={() => onAction("Financeiro")} />}
        {loading ? <div className="ax-tiles" aria-busy="true" aria-label="Carregando indicadores">{[1, 2, 3, 4].map((n) => <div key={n} className="ax-tile ax-wait" />)}</div>
          : rows ? <div className="ax-tiles">
            <Tile label="Faturamento" foot={tile("gross")}><Money cents={measure("gross", rows.now, currency)} currency={currency} /></Tile>
            <Tile label="Resultado líquido" foot={tile("net")}><Money cents={measure("net", rows.now, currency)} currency={currency} /></Tile>
            <Tile label="Aprovação" foot={tile("approval")}><Count value={Math.round(measure("approval", rows.now, currency))} format={(n) => n + "%"} /></Tile>
            <Tile label="Vendas aprovadas" foot={tile("count")}><Count value={measure("count", rows.now, currency)} /></Tile>
          </div>
          : <div className="ax-problem" role="alert"><AlertCircle size={20} /><div><b>Indicadores indisponíveis</b><p>{data.sales.status === "error" ? "Não foi possível consultar as vendas." : "Não foi possível converter todos os valores na moeda escolhida."}</p></div><button type="button" className="ax-button is-quiet" onClick={refresh}>Tentar de novo</button></div>}
        {rows && !loading ? <>
          <SalesChartPanel now={rows.now} before={rows.before} bounds={bounds} currency={currency} title="Desempenho" periodText={periodText} metrics={chartMetrics} />
          <ConnectionsPanel rows={rows.now} currency={currency} periodText={periodText} action={canReports ? <button type="button" className="ax-dark-button" onClick={() => onAction("Relatórios")}><ChartNoAxesColumn size={16} />Relatório</button> : undefined} />
        </> : loading && <><div className="ax-dark ax-chart-panel ax-wait" /><div className="ax-dark ax-flow-panel ax-wait" /></>}
        <section className="ax-card ax-recent">
          <header className="ax-panel-head"><h2>Últimas vendas</h2><Link className="ax-link-button" to="/app/vendas">Ver todas</Link></header>
          {data.sales.status !== "ready" ? <p className="ax-hint">{data.sales.status === "error" ? "Vendas indisponíveis agora." : "Carregando…"}</p>
            : recent.length ? <ul>{recent.map((row) => (
              <li key={row.transactionId}><Link to={"/app/vendas/" + encodeURIComponent(row.transactionId)}>
                <span className="ax-row-icon"><MethodIcon method={row.paymentMethod} /></span>
                <span className="ax-row-copy"><b translate="no">{row.productName}</b><small>{row.buyerName ? <span translate="no">{row.buyerName}</span> : "Comprador não informado"} · {new Date(row.occurredAt).toLocaleString(uiLocale(), { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</small></span>
                <span className="ax-row-value"><b>{moneyText(row.amountCents, row.currency)}</b><small className={"is-" + row.status}>{statuses[row.status]}</small></span>
              </Link></li>))}</ul>
            : <div className="ax-empty"><span className="ax-empty-art"><BrandMark size={44} /></span><b>Nenhuma venda no período</b><p>Assim que cair a primeira, ela aparece aqui na hora.</p></div>}
        </section>
        <aside className="ax-side">
          {canCharge && <section className="ax-card ax-charge"><h2>Cobre sem sair daqui</h2><p>Crie um link de Pix, cartão ou boleto e mande para o cliente.</p><button type="button" className="ax-button" onClick={() => onAction("Cobrar")}><ReceiptText size={17} />Criar cobrança</button><BrandMark size={150} /></section>}
          <div className="ax-tiles is-small">
            {canFinance && <Tile label="A receber" onClick={() => onAction("Financeiro")} icon={<ArrowRight size={16} />}>{pending === null ? "—" : <Money cents={pending} currency={currency} />}</Tile>}
            {canSubscriptions && <Tile label="Assinaturas ativas" onClick={() => onAction("Assinaturas")} icon={<ArrowRight size={16} />} foot={activeSubscriptions ? moneyText(monthlyRecurringCents(activeSubscriptions)) + " por mês" : undefined}>{activeSubscriptions ? <Count value={activeSubscriptions.filter((item) => item.status === "active").length} /> : "—"}</Tile>}
            {canFinance && <Tile label="Reserva de imposto" onClick={() => onAction("Reserva de imposto")} icon={<ArrowRight size={16} />} foot="Estimativa, nada é retido">{reserve === null ? "—" : <Money cents={reserve} />}</Tile>}
            {rows && <Tile label="Ticket médio" foot={tile("ticket")}><Money cents={measure("ticket", rows.now, currency)} currency={currency} /></Tile>}
          </div>
        </aside>
      </div>
    </div>
  );
}
