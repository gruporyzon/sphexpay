import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  MotionConfig,
} from "framer-motion";
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  Bell,
  CalendarDays,
  ChevronRight,
  CircleDollarSign,
  CreditCard,
  Plus,
  SlidersHorizontal,
  Wallet,
  X,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { BottomNav, QuickActions } from "./Navigation";
import { DesktopSidebar } from "./DesktopSidebar";
import { readSidebarState, writeSidebarState } from "./sidebarModel";
import { ProfileMenu } from "./ProfileMenu";
import { KpiCard, AnimatedNumber } from "./KpiCard";
import { Chart } from "./Chart";
import { GlassSelect } from "./GlassSelect";
import { TransactionRow } from "./TransactionRow";
import {
  transactions,
  series,
  previous,
  money,
  number,
  type Currency,
  type Theme,
  type Transaction,
} from "./model";
import "./liquid.css";
const periods = [
  ["1", "Hoje"],
  ["7", "Últimos 7 dias"],
  ["30", "Últimos 30 dias"],
  ["90", "Últimos 90 dias"],
] as const;
const currencies = [
  { value: "BRL", label: "BRL · Real" },
  { value: "USD", label: "USD · Dólar" },
  { value: "EUR", label: "EUR · Euro" },
] as const;
const productOptions = ["Todos os produtos", "Plano Scale", "Plano Pro", "Mentoria Founders"].map(value => ({ value, label: value }));
const periodOptions = periods.map(([value, label]) => ({ value, label }));
const statusOptions = ["Todos", "Aprovada", "Pendente", "Recusada"].map(value => ({ value, label: value }));
const initialTheme = (): Theme => {
  try {
    const v = localStorage.getItem("spx-liquid-theme");
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
};
export default function LiquidDashboard() {
  const [theme, setTheme] = useState<Theme>(initialTheme),
    [deviceDark, setDeviceDark] = useState(
      () => matchMedia("(prefers-color-scheme: dark)").matches,
    ),
    [collapsed, setCollapsed] = useState(
      () => readSidebarState<boolean | null>("collapsed", null) ?? matchMedia("(max-width:1279px)").matches,
    ),
    [period, setPeriod] = useState("7"),
    [currency, setCurrency] = useState<Currency>("BRL"),
    [product, setProduct] = useState("Todos os produtos"),
    [tab, setTab] = useState("Operacional"),
    [mode, setMode] = useState("Receita"),
    [modal, setModal] = useState<string | null>(null),
    [selected, setSelected] = useState<Transaction | null>(null),
    [scrolled, setScrolled] = useState(false),
    [refresh, setRefresh] = useState(0),
    [loading, setLoading] = useState(
      () => new URLSearchParams(location.search).get("state") === "loading",
    ),
    [error, setError] = useState(
      () => new URLSearchParams(location.search).get("state") === "error",
    ),
    [status, setStatus] = useState("Todos");
  const toggleSidebar = () => setCollapsed(previous => {
    const next = !previous;
    writeSidebarState("collapsed", next);
    return next;
  });
  useEffect(() => {
    const breakpoint = matchMedia("(max-width:1279px)");
    const sync = () => { if (readSidebarState<boolean | null>("collapsed", null) === null) setCollapsed(breakpoint.matches); };
    const shortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "b" && matchMedia("(min-width:768px)").matches) {
        event.preventDefault();
        setCollapsed(previous => {const next = !previous;writeSidebarState("collapsed", next);return next;});
      }
    };
    breakpoint.addEventListener("change", sync);
    window.addEventListener("keydown", shortcut);
    return () => { breakpoint.removeEventListener("change", sync); window.removeEventListener("keydown", shortcut); };
  }, []);
  const dark = theme === "dark" || (theme === "system" && deviceDark);
  useLayoutEffect(() => {
    const root = document.documentElement;
    const previousTheme = root.getAttribute("data-spx-liquid-theme");
    const existingMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const meta = existingMeta ?? document.createElement("meta");
    const previousColor = meta.getAttribute("content");
    if (!existingMeta) {
      meta.name = "theme-color";
      document.head.append(meta);
    }
    root.setAttribute("data-spx-liquid-theme", dark ? "dark" : "light");
    meta.content = dark ? "#000000" : "#ffffff";
    return () => {
      if (previousTheme === null) root.removeAttribute("data-spx-liquid-theme");
      else root.setAttribute("data-spx-liquid-theme", previousTheme);
      if (!existingMeta) meta.remove();
      else if (previousColor === null) meta.removeAttribute("content");
      else meta.content = previousColor;
    };
  }, [dark]);
  useEffect(() => {
    const m = matchMedia("(prefers-color-scheme: dark)"),
      sync = () => setDeviceDark(m.matches);
    m.addEventListener("change", sync);
    return () => m.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("spx-liquid-theme", theme);
    } catch {
      /* local only */
    }
  }, [theme]);
  useEffect(() => {
    if (!modal && !selected) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setModal(null);
        setSelected(null);
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [modal, selected]);
  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => {
      setLoading(false);
      setError(false);
      setRefresh((v) => v + 1);
    }, 650);
    return () => clearTimeout(t);
  }, [loading]);
  const factor =
    (Number(period) / 7) *
    (product === "Todos os produtos"
      ? 1
      : product === "Plano Scale"
        ? 0.42
        : product === "Plano Pro"
          ? 0.28
          : 0.3);
  const filtered = useMemo(
    () =>
      transactions.filter(
        (t) =>
          (product === "Todos os produtos" || t.product === product) &&
          (status === "Todos" || t.status === status),
      ),
    [product, status],
  );
  const amounts = series.map((v) => v * factor),
    prior = previous.map((v) => v * factor),
    gross = 48234900 * factor,
    net = gross * 0.926,
    approval = 96.8,
    ticket = 348.2,
    comparison = "vs período anterior";
  const format = (v: number) => money(v, currency, true),
    periodText = periods.find((x) => x[0] === period)?.[1] || "Últimos 7 dias";
  const doAction = (name: string) => setModal(name),
    nav = (name: string) => {
      if (name === "Visão geral") {
        setModal(null);
        setSelected(null);
        document
          .querySelector(".spx-liquid")
          ?.scrollTo({ top: 0, behavior: "smooth" });
      } else doAction(name);
    };
  const exportCsv = () => {
    const csv = [
      "ID;Cliente;Produto;Método;Status;Valor (BRL)",
      ...filtered.map((t) =>
        [t.id, t.name, t.product, t.method, t.status, t.amount.toFixed(2)].join(
          ";",
        ),
      ),
    ].join("\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "sphexpay-demonstracao.csv";
    a.click();
    URL.revokeObjectURL(url);
  };
  const commonCards = (
    <>
      <KpiCard
        label="Receita líquida"
        value={net}
        format={format}
        delta={9.8}
        period={comparison}
        icon={Wallet}
        index={1}
      />
      <KpiCard
        label="Taxa de aprovação"
        value={approval}
        format={(v) => number(v) + "%"}
        delta={2.1}
        period={comparison}
        icon={ShieldCheck}
        index={2}
      />
      <KpiCard
        label="Ticket médio"
        value={ticket}
        format={(v) => money(v, currency)}
        delta={-1.3}
        period={comparison}
        icon={CreditCard}
        index={3}
      />
    </>
  );
  return (
    <MotionConfig reducedMotion="user">
      <div
        className={
          "spx-liquid " +
          (dark ? "spx-dark" : "spx-light") +
          (collapsed ? " side-collapsed" : "")
        }
        onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 60)}
      >
        <DesktopSidebar
          active={modal || "Visão geral"}
          collapsed={collapsed}
          onCollapse={toggleSidebar}
          onNavigate={nav}
          theme={theme}
          setTheme={setTheme}
          rows={transactions}
          onTransaction={row => {setModal(null);setSelected(row);}}
        />
        <div className="spx-main">
          <header className={"spx-top " + (scrolled ? "is-scrolled" : "")}>
            <div className="spx-top-left">
              <div className="spx-breadcrumb">
                Operacional <ChevronRight size={13} /> <b>Dashboard</b>
              </div>
              <span className="spx-mobile-greeting">
                {scrolled ? "Visão geral" : "Olá, Ronaldy"}
              </span>
            </div>
            <div className="spx-top-right">
              <span className="spx-demo-chip">
                <i />
                Demonstração
              </span>
              <button
                className="spx-icon-button"
                aria-label="Notificações"
                onClick={() => doAction("Notificações")}
              >
                <Bell size={20} />
              </button>
              <ProfileMenu
                theme={theme}
                setTheme={setTheme}
                onAction={doAction}
              />
            </div>
          </header>
          <main className="spx-content w-full">
            <div className="spx-title-row">
              <div>
                <h1>Visão geral</h1>
                <p>Acompanhe os resultados e o desempenho da sua operação.</p>
              </div>
              <LayoutGroup id="spx-top-tabs">
                <div className="spx-tabs">
                  {["Operacional", "Financeiro", "Relatórios"].map((label) => (
                    <button
                      key={label}
                      aria-pressed={tab === label}
                      onClick={() => {
                        setTab(label);
                        if (label !== "Operacional") doAction(label);
                      }}
                    >
                      {tab === label && (
                        <motion.i
                          layoutId="spx-tab-active"
                          transition={{
                            type: "spring",
                            stiffness: 420,
                            damping: 32,
                          }}
                        />
                      )}
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </LayoutGroup>
            </div>
            <div className="spx-filters">
              <div className="spx-filter-left min-w-0">
                <span className="spx-filter-label">Filtros</span>
                <GlassSelect<Currency>
                  className="spx-chip" label="Moeda" value={currency}
                  options={currencies} onChange={setCurrency} icon={<CircleDollarSign size={16} />}
                />
                <GlassSelect
                  className="spx-chip" label="Período" value={period}
                  options={periodOptions} onChange={setPeriod} icon={<CalendarDays size={16} />}
                />
                <GlassSelect
                  className="spx-chip spx-product-filter" label="Produto" value={product}
                  options={productOptions} onChange={setProduct} icon={<CreditCard size={16} />}
                />
                <button
                  className="spx-chip spx-filter-plus"
                  aria-label="Mais filtros"
                  onClick={() => doAction("Filtros")}
                >
                  <Plus size={17} />
                </button>
              </div>
              <div className="spx-filter-actions">
                <button
                  className="spx-chip"
                  onClick={() => setLoading(true)}
                  aria-label="Atualizar indicadores"
                >
                  <RefreshCw size={16} className={loading ? "spx-spin" : ""} />
                </button>
                <button className="spx-chip spx-export" onClick={exportCsv}>
                  <ArrowDownToLine size={16} /> Exportar
                </button>
              </div>
            </div>
            {error && (
              <div className="spx-panel spx-error" role="alert">
                <AlertCircle size={22} />
                <div>
                  <b>Não foi possível carregar os indicadores.</b>
                  <p>
                    Falha de demonstração. Tente novamente para restaurar a
                    visualização.
                  </p>
                </div>
                <button
                  className="spx-chip"
                  onClick={() => setLoading(true)}
                  disabled={loading}
                >
                  {loading ? "Carregando…" : "Tentar novamente"}
                </button>
              </div>
            )}
            <div className="spx-mobile-hero">
              <KpiCard
                hero
                label="Saldo disponível"
                value={1248234.9}
                format={(v) => money(v, currency, true)}
                delta={12.4}
                period="vs 7 dias anteriores"
              />
            </div>
            {loading ? (
              <div
                className="spx-kpis spx-loading"
                aria-label="Carregando indicadores"
              >
                {Array.from({ length: 4 }, (_, i) => (
                  <div key={i} className="spx-skeleton" />
                ))}
              </div>
            ) : (
              <div className="spx-kpis" key={refresh}>
                <KpiCard
                  label="Volume processado"
                  value={gross}
                  format={format}
                  delta={12.4}
                  period={period === "7" ? "vs 7 dias anteriores" : comparison}
                  hero
                />
                {commonCards}
              </div>
            )}
            <div className="spx-chart-wrap">
              <Chart
                key={refresh + mode + period + product}
                data={
                  mode === "Receita"
                    ? amounts
                    : amounts.map((v) => Math.round(v / ticket))
                }
                comparison={
                  mode === "Receita"
                    ? prior
                    : prior.map((v) => Math.round(v / ticket))
                }
                currency={currency}
                mode={mode}
                onModeChange={setMode}
                period={periodText}
                days={Number(period)}
              />
            </div>
            <QuickActions onAction={doAction} />
            <div className="spx-detail-grid">
              <section className="spx-panel spx-recent">
                <div className="spx-panel-head">
                  <div>
                    <h2>Últimas transações</h2>
                    <p>Movimentações recentes da sua operação</p>
                  </div>
                  <button
                    className="spx-text-button"
                    onClick={() => doAction("Vendas")}
                  >
                    Ver todas <ArrowRight size={16} />
                  </button>
                </div>
                <div className="spx-tx-head">
                  <span>Cliente / produto</span>
                  <span>Método</span>
                  <span>Status</span>
                  <span>Valor</span>
                  <span>Hora</span>
                </div>
                {filtered.length ? (
                  filtered
                    .slice(0, 5)
                    .map((t) => (
                      <TransactionRow
                        key={t.id}
                        transaction={t}
                        currency={currency}
                        onSelect={() => setSelected(t)}
                      />
                    ))
                ) : (
                  <div className="spx-empty">
                    <SlidersHorizontal size={24} />
                    <b>Nenhuma transação encontrada</b>
                    <p>Altere os filtros para visualizar outros resultados.</p>
                    <button
                      onClick={() => {
                        setProduct("Todos os produtos");
                        setStatus("Todos");
                      }}
                    >
                      Limpar filtros
                    </button>
                  </div>
                )}
              </section>
              <section className="spx-panel spx-methods">
                <div className="spx-panel-head">
                  <div>
                    <h2>Métodos de pagamento</h2>
                    <p>Distribuição por volume processado</p>
                  </div>
                </div>
                <div className="spx-method-total">
                  <strong>{format(gross)}</strong>
                  <span>100% do volume</span>
                </div>
                <div className="spx-stacked">
                  <i />
                  <i />
                  <i />
                </div>
                {[
                  { name: "Pix", share: 58, color: "var(--spx-brand)" },
                  {
                    name: "Cartão de crédito",
                    share: 34,
                    color: "var(--spx-track-2)",
                  },
                  { name: "Boleto", share: 8, color: "var(--spx-track-3)" },
                ].map((x) => (
                  <div className="spx-method-row" key={x.name}>
                    <div>
                      <span>
                        <i style={{ background: x.color }} />
                        {x.name}
                      </span>
                      <b>{x.share}%</b>
                    </div>
                    <div className="spx-method-track">
                      <motion.i
                        initial={{ width: 0 }}
                        animate={{ width: x.share + "%" }}
                        transition={{ duration: 0.65 }}
                        style={{ background: x.color }}
                      />
                    </div>
                  </div>
                ))}
              </section>
              <section className="spx-panel spx-small-panel">
                <div className="spx-panel-head">
                  <div>
                    <h2>Assinaturas ativas</h2>
                    <p>Receita recorrente mensal</p>
                  </div>
                  <span className="spx-metric-icon">
                    <RefreshCw size={19} />
                  </span>
                </div>
                <div className="spx-small-value">
                  <strong>
                    <AnimatedNumber value={1842} format={number} />
                  </strong>
                  <span className="spx-positive">
                    <ArrowUpRight size={15} /> +8,2%
                  </span>
                </div>
                <div className="spx-small-footer">
                  <span>MRR</span>
                  <b>{money(384600, currency)}</b>
                  <button
                    onClick={() => nav("Assinaturas")}
                    className="spx-text-button"
                    aria-label="Ver assinaturas"
                  >
                    <ArrowRight size={18} />
                  </button>
                </div>
              </section>
              <section className="spx-panel spx-small-panel">
                <div className="spx-panel-head">
                  <div>
                    <h2>Saldo a liberar</h2>
                    <p>Valores em processamento</p>
                  </div>
                  <span className="spx-metric-icon">
                    <Wallet size={19} />
                  </span>
                </div>
                <div className="spx-small-value">
                  <strong>
                    <AnimatedNumber
                      value={286450}
                      format={(v) => money(v, currency)}
                    />
                  </strong>
                </div>
                <div className="spx-small-footer">
                  <span>Reserva de imposto</span>
                  <b>{money(34880, currency)}</b>
                  <button
                    onClick={() => nav("Financeiro")}
                    className="spx-text-button"
                    aria-label="Ver financeiro"
                  >
                    <ArrowRight size={18} />
                  </button>
                </div>
              </section>
            </div>
            <footer className="spx-page-foot">
              SphexPay · Dados fictícios para avaliação visual
            </footer>
          </main>
        </div>
        <BottomNav
          active={modal || "Visão geral"}
          onNavigate={nav}
          onAction={doAction}
        />
        <AnimatePresence>
          {(modal || selected) && (
            <motion.div
              className="spx-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setModal(null);
                setSelected(null);
                setTab("Operacional");
              }}
            >
              <motion.section
                className="spx-action-dialog"
                initial={{ opacity: 0, y: 12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12 }}
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-label={modal || "Detalhes da transação"}
              >
                <header>
                  <h2>{selected ? "Detalhes da transação" : modal}</h2>
                  <button
                    className="spx-icon-button"
                    onClick={() => {
                      setModal(null);
                      setSelected(null);
                      setTab("Operacional");
                    }}
                    aria-label="Fechar"
                  >
                    <X />
                  </button>
                </header>
                {selected ? (
                  <>
                    <p>
                      {selected.id} · {selected.time}
                    </p>
                    <strong className="spx-dialog-amount">
                      {money(selected.amount, currency)}
                    </strong>
                    <dl>
                      {[
                        ["Cliente", selected.name],
                        ["Produto", selected.product],
                        ["Método", selected.method],
                        ["Status", selected.status],
                      ].map(([k, v]) => (
                        <div key={k}>
                          <dt>{k}</dt>
                          <dd>{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </>
                ) : modal === "Filtros" ? (
                  <div className="spx-modal-filters">
                    <div className="spx-glass-field">
                      <span>Produto</span>
                      <GlassSelect label="Produto" value={product} options={productOptions} onChange={setProduct} className="spx-glass-field-trigger" />
                    </div>
                    <div className="spx-glass-field">
                      <span>Status</span>
                      <GlassSelect label="Status" value={status} options={statusOptions} onChange={setStatus} className="spx-glass-field-trigger" />
                    </div>
                    <button
                      className="spx-primary"
                      onClick={() => setModal(null)}
                    >
                      Aplicar filtros
                    </button>
                  </div>
                ) : modal === "Nova ação" ? (
                  <QuickActions onAction={doAction} />
                ) : modal === "Vendas" ? (
                  <div>
                    {filtered.map((t) => (
                      <TransactionRow
                        key={t.id}
                        transaction={t}
                        currency={currency}
                        onSelect={() => {
                          setModal(null);
                          setSelected(t);
                        }}
                      />
                    ))}
                  </div>
                ) : (
                  <>
                    <p>
                      Esta é a prévia visual da Visão geral. O módulo {modal}{" "}
                      será integrado à operação existente na próxima etapa.
                    </p>
                    <p>
                      Nenhuma ação financeira ou alteração de conta será
                      realizada.
                    </p>
                  </>
                )}
                <button
                  className="spx-chip spx-dismiss"
                  onClick={() => {
                    setModal(null);
                    setSelected(null);
                    setTab("Operacional");
                  }}
                >
                  Voltar à Visão geral
                </button>
              </motion.section>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
