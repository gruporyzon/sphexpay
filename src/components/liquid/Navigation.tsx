import { useState } from "react";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "framer-motion";
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  ChevronDown,
  CircleHelp,
  Grid2X2,
  Handshake,
  Home,
  LayoutDashboard,
  Link2,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  Users,
  Wallet,
  Repeat2,
  Plug,
  X,
  ReceiptText,
  Landmark,
  type LucideIcon,
} from "lucide-react";
import { GlassTooltip } from "./GlassTooltip";
const entries: { name: string; icon: LucideIcon; count?: string }[] = [
  { name: "Visão geral", icon: LayoutDashboard },
  { name: "Vendas", icon: ArrowLeftRight, count: "248" },
  { name: "Produtos", icon: Package, count: "11" },
  { name: "Assinaturas", icon: Repeat2, count: "03" },
  { name: "Clientes", icon: Users },
  { name: "Repasses", icon: Handshake, count: "06" },
  { name: "Financeiro", icon: Wallet },
  { name: "Relatórios", icon: BarChart3 },
  { name: "Integrações", icon: Plug },
  { name: "Configurações", icon: Settings },
];
export function Brand() {
  return (
    <div className="spx-brand">
      <span className="spx-mark" aria-hidden="true">
        <i />
      </span>
      <b>
        Sphex<span>Pay</span>
      </b>
    </div>
  );
}
export function Sidebar({
  active,
  collapsed,
  onCollapse,
  onNavigate,
}: {
  active: string;
  collapsed: boolean;
  onCollapse: () => void;
  onNavigate: (s: string) => void;
}) {
  const [hover, setHover] = useState<string | null>(null),
    reduced = useReducedMotion();
  return (
    <aside className={"spx-sidebar " + (collapsed ? "collapsed" : "")}>
      <div className="spx-side-top">
        <Brand />
        <button
          className="spx-icon-button spx-collapse"
          onClick={onCollapse}
          aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
        >
          {collapsed ? (
            <PanelLeftOpen size={17} />
          ) : (
            <PanelLeftClose size={17} />
          )}
        </button>
      </div>
      <div className="spx-account">
        <span className="spx-account-symbol">R</span>
        <span>
          <b>Grupo Ryzon</b>
          <small>Conta de produtor</small>
        </span>
        <ChevronDown size={15} />
      </div>
      <LayoutGroup id="spx-side">
        <nav
          className="spx-side-nav"
          aria-label="Navegação principal"
          onMouseLeave={() => setHover(null)}
        >
          {entries.map(({ name, icon: Icon, count }, i) => (
            <div key={name}>
              {i === 0 && <label>Operacional</label>}
              {i === 5 && <label>Gestão</label>}
              <GlassTooltip label={name}>{tooltip => (
              <button
                {...tooltip}
                aria-label={name}
                aria-current={active === name ? "page" : undefined}
                onMouseEnter={() => setHover(name)}
                onFocus={(e) => { setHover(name); tooltip.onFocus?.(e); }}
                onBlur={(e) => { setHover(null); tooltip.onBlur?.(e); }}
                onClick={() => onNavigate(name)}
                className="spx-nav-item"
              >
                {(hover || active) === name && (
                  <motion.span
                    layoutId="side-highlight"
                    className="spx-nav-highlight"
                    transition={
                      reduced
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 420, damping: 34 }
                    }
                  />
                )}
                <Icon size={19} />
                <span>{name}</span>
                {count && <small className="spx-nav-count">{count}</small>}
                {name === "Relatórios" && (
                  <small className="spx-nav-new">novo</small>
                )}
              </button>
              )}</GlassTooltip>
            </div>
          ))}
        </nav>
      </LayoutGroup>
      <div className="spx-side-bottom">
        <button
          onClick={() => onNavigate("Notificações")}
          className="spx-nav-item"
        >
          <Bell size={19} />
          <span>Notificações</span>
        </button>
        <button onClick={() => onNavigate("Suporte")} className="spx-nav-item">
          <CircleHelp size={19} />
          <span>Suporte</span>
        </button>
        <div className="spx-side-live">
          <i />
          <span>Ambiente demonstrativo</span>
        </div>
      </div>
    </aside>
  );
}
export function BottomNav({
  active,
  onNavigate,
  onAction,
}: {
  active: string;
  onNavigate: (s: string) => void;
  onAction: (s: string) => void;
}) {
  const [more, setMore] = useState(false),
    reduced = useReducedMotion();
  const items = [
    { name: "Visão geral", label: "Início", icon: Home },
    { name: "Vendas", label: "Vendas", icon: ArrowLeftRight },
    { name: "Ação", label: "", icon: Plus },
    { name: "Financeiro", label: "Financeiro", icon: Wallet },
    { name: "Mais", label: "Mais", icon: Grid2X2 },
  ];
  function tap(name: string) {
    navigator.vibrate?.(10);
    if (name === "Ação") onAction("Nova ação");
    else if (name === "Mais") setMore((v) => !v);
    else {
      setMore(false);
      onNavigate(name);
    }
  }
  return (
    <>
      <LayoutGroup id="spx-bottom">
        <nav className="spx-bottom-nav" aria-label="Navegação mobile">
          {items.map(({ name, label, icon: Icon }) => (
            <button
              key={name}
              onClick={() => tap(name)}
              className={name === "Ação" ? "spx-central" : ""}
              aria-label={label || "Nova ação"}
              aria-current={active === name ? "page" : undefined}
            >
              {(active === name || (name === "Mais" && more)) && (
                <motion.i
                  layoutId="mobile-active"
                  className="spx-mobile-active"
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 420, damping: 32 }
                  }
                />
              )}
              <Icon size={name === "Ação" ? 25 : 21} />
              {label && <span>{label}</span>}
            </button>
          ))}
        </nav>
      </LayoutGroup>
      <AnimatePresence>
        {more && (
          <motion.div
            className="spx-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMore(false)}
          >
            <motion.section
              className="spx-sheet spx-more"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="spx-handle" />
              <header>
                <h2>Mais módulos</h2>
                <button
                  className="spx-icon-button"
                  onClick={() => setMore(false)}
                  aria-label="Fechar"
                >
                  <X />
                </button>
              </header>
              {entries
                .filter(
                  (e) =>
                    !["Visão geral", "Vendas", "Financeiro"].includes(e.name),
                )
                .map(({ name, icon: Icon }) => (
                  <button
                    className="spx-menu-row"
                    onClick={() => {
                      setMore(false);
                      onNavigate(name);
                    }}
                    key={name}
                  >
                    <Icon size={20} />
                    {name}
                  </button>
                ))}
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
export function QuickActions({ onAction }: { onAction: (s: string) => void }) {
  return (
    <section className="spx-quick">
      <h2>Ações rápidas</h2>
      <div>
        {[
          { name: "Cobrar", icon: ReceiptText },
          { name: "Link de pagamento", icon: Link2 },
          { name: "Sacar", icon: Landmark },
          { name: "Produtos", icon: Package },
        ].map(({ name, icon: Icon }) => (
          <motion.button
            key={name}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              navigator.vibrate?.(10);
              onAction(name);
            }}
          >
            <span>
              <Icon size={23} />
            </span>
            <small>{name}</small>
          </motion.button>
        ))}
      </div>
    </section>
  );
}
