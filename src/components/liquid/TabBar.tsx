// Navegação do celular: barra flutuante de vidro (estilo iPhone) com quatro abas,
// botão "Mais" separado que abre um painel de vidro para cima, com efeito mola.
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { tapFeedback } from "../../lib/tapFeedback";
import { G, moduleGlyph, moduleTint, type Glyph } from "./glyphs";

type Entry = { name: string };
const tabs: { name: string; label: string; icon: Glyph; owns: string[] }[] = [
  { name: "Visão geral", label: "Início", icon: G.home, owns: ["Visão geral"] },
  { name: "Vendas", label: "Vendas", icon: G.sales, owns: ["Vendas", "Vendas ao vivo"] },
  { name: "Produtos", label: "Produtos", icon: G.products, owns: ["Produtos", "Checkouts", "Links de pagamento", "Cupons", "Fretes"] },
  { name: "Financeiro", label: "Financeiro", icon: G.finance, owns: ["Financeiro", "Repasses", "Cobranças", "Taxas", "Reserva de imposto"] },
];
const quick = [
  { name: "Cobrar", label: "Cobrar", icon: G.charges, target: "Cobranças" },
  { name: "Link de pagamento", label: "Link", icon: G.links, target: "Links de pagamento" },
  { name: "Sacar", label: "Sacar", icon: G.withdraw, target: "Repasses" },
  { name: "Checkouts", label: "Checkout", icon: G.checkout, target: "Checkouts" },
];
const sections: { label: string; names: string[] }[] = [
  { label: "Vendas", names: ["Vendas ao vivo", "Assinaturas", "Clientes", "Relatórios"] },
  { label: "Catálogo", names: ["Checkouts", "Links de pagamento", "Cupons", "Fretes", "Vitrine"] },
  { label: "Dinheiro", names: ["Repasses", "Cobranças", "Taxas", "Reserva de imposto"] },
  { label: "Crescimento", names: ["Afiliados", "Social", "Premiações", "Competição"] },
  { label: "Conta", names: ["Integrações", "Verificação", "Notificações", "Configurações", "Suporte"] },
];

export function TabBar({ active, allowedEntries, onNavigate, onAction }: {
  active: string;
  allowedEntries: Entry[];
  onNavigate: (name: string) => void;
  onAction: (name: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);
  const allowed = (name: string) => name === "Suporte" || allowedEntries.some((entry) => entry.name === name);
  const visibleTabs = tabs.filter((tab) => allowed(tab.name));
  const current = visibleTabs.find((tab) => tab.owns.includes(active))?.name;
  const spring = reduced ? { duration: 0 } : { type: "spring" as const, stiffness: 520, damping: 38, mass: 0.8 };

  useEffect(() => {
    if (!open) return;
    panel.current?.focus();
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open]);
  useEffect(() => { setOpen(false); }, [active]);

  const go = (name: string) => { tapFeedback(); setOpen(false); onNavigate(name); };

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            key="scrim"
            className="lq-more-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.22 }}
            onClick={() => setOpen(false)}
          />
        )}
        {open && (
          <motion.div
            key="panel"
            ref={panel}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label="Mais módulos"
            className="lq-more-panel lq-glass"
            style={{ transformOrigin: "calc(100% - 30px) calc(100% + 40px)" }}
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.18, y: 56, filter: "blur(10px)" }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.2, y: 56, filter: "blur(8px)" }}
            transition={spring}
            drag={reduced ? false : "y"}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.6 }}
            onDragEnd={(_, info) => { if (info.offset.y > 80 || info.velocity.y > 500) setOpen(false); }}
          >
            <div className="lq-more-grabber" aria-hidden="true" />
            <div className="lq-more-quick">
              {quick.filter((item) => allowed(item.target)).map(({ name, label, icon: Icon }, index) => (
                <motion.button
                  type="button"
                  key={name}
                  initial={reduced ? false : { opacity: 0, y: 14, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ ...spring, delay: reduced ? 0 : 0.04 + index * 0.03 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={() => { tapFeedback(); setOpen(false); onAction(name); }}
                >
                  <span><Icon size={22} weight="duotone" /></span>
                  <small>{label}</small>
                </motion.button>
              ))}
            </div>
            <div className="lq-more-scroll">
              {sections.map((section, sectionIndex) => {
                const names = section.names.filter(allowed);
                if (!names.length) return null;
                return (
                  <section key={section.label}>
                    <h3>{section.label}</h3>
                    <div className="lq-more-grid">
                      {names.map((name, index) => {
                        const Icon = moduleGlyph[name] ?? G.more;
                        return (
                          <motion.button
                            type="button"
                            key={name}
                            className={active === name ? "is-active" : undefined}
                            aria-current={active === name ? "page" : undefined}
                            initial={reduced ? false : { opacity: 0, y: 18, scale: 0.86 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ ...spring, delay: reduced ? 0 : 0.08 + sectionIndex * 0.035 + index * 0.018 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => (name === "Suporte" ? (setOpen(false), onAction("Suporte")) : go(name))}
                          >
                            <span className="lq-app-icon" style={{ "--tint": moduleTint[name] ?? "#8e8e93" } as React.CSSProperties}>
                              <Icon size={23} weight="fill" />
                            </span>
                            <small>{name}</small>
                          </motion.button>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="lq-tabbar-wrap">
        <LayoutGroup id="lq-tabbar">
          <nav className="lq-tabbar lq-glass" aria-label="Navegação principal">
            {visibleTabs.map(({ name, label, icon: Icon }) => {
              const isActive = current === name && !open;
              return (
                <motion.button
                  type="button"
                  key={name}
                  aria-label={label}
                  aria-current={isActive ? "page" : undefined}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => go(name)}
                >
                  {isActive && <motion.i layoutId="lq-tab-lens" className="lq-tab-lens" transition={spring} />}
                  <Icon size={23} weight={isActive ? "fill" : "regular"} />
                  <span>{label}</span>
                </motion.button>
              );
            })}
          </nav>
        </LayoutGroup>
        <motion.button
          type="button"
          className={"lq-tabbar-more lq-glass" + (open ? " is-open" : "") + (!current && !open ? " has-current" : "")}
          aria-label={open ? "Fechar menu" : "Mais"}
          aria-expanded={open}
          whileTap={{ scale: 0.88 }}
          onClick={() => { tapFeedback(); setOpen((value) => !value); }}
        >
          <motion.span animate={{ rotate: open ? 90 : 0, scale: open ? 0.92 : 1 }} transition={spring}>
            {open ? <G.close size={21} /> : <G.more size={23} weight={!current ? "fill" : "regular"} />}
          </motion.span>
        </motion.button>
      </div>
    </>
  );
}
