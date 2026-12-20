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
  Grid2X2,
  Handshake,
  Home,
  LayoutDashboard,
  Link2,
  Package,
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
export function BottomNav({
  active,
  onNavigate,
  onAction, allowedEntries,
}: {
  active: string;
  allowedEntries?: {name:string;icon:import("./sidebarModel").SideIcon}[];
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
          {items.filter(item=>!allowedEntries||["Ação","Mais"].includes(item.name)||allowedEntries.some(entry=>entry.name===item.name)).map(({ name, label, icon: Icon }) => (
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
              {(allowedEntries??entries)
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
export function QuickActions({ onAction, allowed }: { onAction: (s: string) => void; allowed?:string[] }) {
  return (
    <section className="spx-quick">
      <h2>Ações rápidas</h2>
      <div>
        {[
          { name: "Cobrar", icon: ReceiptText },
          { name: "Link de pagamento", icon: Link2 },
          { name: "Sacar", icon: Landmark },
          { name: "Produtos", icon: Package },
        ].filter(item=>!allowed||allowed.includes(item.name)).map(({ name, icon: Icon }) => (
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
