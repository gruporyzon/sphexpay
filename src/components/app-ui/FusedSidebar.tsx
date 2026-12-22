// Menu do computador: a barra de ícones e o painel de módulos são uma peça só, unidos por uma ponte que acompanha o ícone aberto.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from "framer-motion";
import { ArrowLeftRight, ChevronRight, LayoutDashboard, PanelLeftClose, PanelLeftOpen, Pin, Plus, Search, Settings, Wallet } from "lucide-react";
import type { RealSidebar } from "../liquid/DesktopSidebar";
import { ProfileMenu } from "../liquid/ProfileMenu";
import { CommandPalette } from "../liquid/CommandPalette";
import { GlassSelect } from "../liquid/GlassSelect";
import type { Theme } from "../liquid/model";
import { readSidebarState, writeSidebarState, type SideEntry } from "../liquid/sidebarModel";
import { BrandMark } from "./Wallet";
import { tapFeedback } from "../../lib/tapFeedback";

const RAIL = 68, GAP = 11, PANEL = 238, spring = { type: "spring", stiffness: 340, damping: 32, mass: 0.9 } as const;
const icons: Record<string, SideEntry["icon"]> = { Visão: LayoutDashboard, Vendas: ArrowLeftRight, Criar: Plus, Dinheiro: Wallet, Sistema: Settings };

/** Contorno único: barra, painel e a ponte entre eles, com as curvas para dentro. */
export function fusedPath(height: number, open: number, y: number) {
  const r = RAIL / 2, right = RAIL + GAP + PANEL * open, room = right - RAIL - GAP, H = height, h = 25;
  const rail = `M0 ${r}A${r} ${r} 0 0 1 ${RAIL} ${r}`;
  if (room < 6) return `${rail}V${H - r}A${r} ${r} 0 0 1 0 ${H - r}Z`;
  const p = Math.min(30, room / 2), g = GAP / 2, left = RAIL + GAP, at = Math.max(r + h + 4, Math.min(H - r - h - 4, y));
  return `${rail}V${at - h}A${g} ${g} 0 0 0 ${left} ${at - h}V${p}A${p} ${p} 0 0 1 ${left + p} 0H${right - p}A${p} ${p} 0 0 1 ${right} ${p}V${H - p}A${p} ${p} 0 0 1 ${right - p} ${H}H${left + p}A${p} ${p} 0 0 1 ${left} ${H - p}V${at + h}A${g} ${g} 0 0 0 ${RAIL} ${at + h}V${H - r}A${r} ${r} 0 0 1 0 ${H - r}Z`;
}
type Props = { real: RealSidebar; active: string; collapsed: boolean; onCollapse: () => void; onNavigate: (name: string) => void; theme: Theme; setTheme: (theme: Theme) => void };
export function FusedSidebar({ real, active, collapsed, onCollapse, onNavigate, theme, setTheme }: Props) {
  const reduced = useReducedMotion(), root = useRef<HTMLElement>(null), shape = useRef<SVGPathElement>(null), edge = useRef<SVGPathElement>(null), body = useRef<HTMLDivElement>(null), searchButton = useRef<HTMLButtonElement>(null);
  const { scope, groups, footer, events } = real, pages = [...groups.flatMap((group) => group.entries.flatMap((entry) => [entry, ...(entry.children ?? [])])), ...footer];
  const actions = real.actions.map((item) => ({ name: item.name, icon: item.icon as SideEntry["icon"], target: item.target ?? item.name }));
  const rail = [...groups.slice(0, 2).map((group) => group.label), ...(actions.length ? ["Criar"] : []), ...groups.slice(2).map((group) => group.label)];
  const home = groups.find((group) => group.entries.some((entry) => entry.name === active || entry.children?.some((child) => child.name === active)))?.label ?? "";
  const [group, setGroup] = useState(home || rail[0]), [peek, setPeek] = useState(false), [command, setCommand] = useState(false);
  const [pinned, setPinned] = useState<string[]>(() => readSidebarState(scope + "pinned", [])), [expanded, setExpanded] = useState<string[]>(() => readSidebarState(scope + "expanded", ["Vendas", "Produtos"])), [seen, setSeen] = useState<Record<string, string[]>>(() => readSidebarState(scope + "seen", {}));
  const open = !collapsed || peek, y = useMotionValue(0), width = useMotionValue(open ? 1 : 0), ready = useRef(false);
  useEffect(() => { if (home) setGroup(home); }, [home, active]);

  const draw = useCallback(() => {
    const height = root.current?.clientHeight ?? 0, o = Math.max(0, width.get());
    if (!height) return;
    const d = fusedPath(height, o, y.get());
    shape.current?.setAttribute("d", d); edge.current?.setAttribute("d", d);
    if (body.current) { body.current.style.opacity = String(Math.max(0, Math.min(1, (o - 0.45) / 0.45))); body.current.style.transform = `translateX(${(Math.min(1, o) - 1) * 26}px)`; body.current.style.clipPath = `inset(0 ${Math.max(0, (1 - o) * PANEL)}px 0 0 round 28px)`; }
  }, [width, y]);
  useLayoutEffect(() => {
    const offs = [y.on("change", draw), width.on("change", draw)], size = new ResizeObserver(() => { const button = root.current?.querySelector<HTMLElement>(`[data-rail="${CSS.escape(groupRef.current)}"]`); if (button) y.jump(button.offsetTop + button.offsetHeight / 2); draw(); });
    if (root.current) size.observe(root.current);
    return () => { offs.forEach((off) => off()); size.disconnect(); };
  }, [draw, y, width]);
  const groupRef = useRef(group); groupRef.current = group;
  useLayoutEffect(() => {
    const button = root.current?.querySelector<HTMLElement>(`[data-rail="${CSS.escape(group)}"]`), goal = button ? button.offsetTop + button.offsetHeight / 2 : 0;
    if (!ready.current || reduced || width.get() < 0.05) { y.jump(goal); ready.current = true; draw(); return; }
    const run = animate(y, goal, spring); return () => run.stop();
  }, [group, reduced, y, width, draw]);
  useLayoutEffect(() => { const goal = open ? 1 : 0; if (reduced) { width.jump(goal); draw(); return; } const run = animate(width, goal, spring); return () => run.stop(); }, [open, reduced, width, draw]);

  const markRead = useCallback((name: string) => {
    const ids = events[name === "Links de pagamento" ? "Vendas" : name] ?? [];
    if (!ids.length) return;
    setSeen((old) => { const next = [...new Set([...(old[name] ?? []), ...ids])]; if (next.length === (old[name] ?? []).length) return old; const updated = { ...old, [name]: next }; writeSidebarState(scope + "seen", updated); return updated; });
  }, [events, scope]);
  useEffect(() => { markRead(active); }, [active, markRead]);
  const go = (name: string) => { tapFeedback(); markRead(name); onNavigate(name); if (peek) setPeek(false); };
  const save = (key: string, set: typeof setPinned, name: string) => set((old) => { const next = old.includes(name) ? old.filter((item) => item !== name) : [...old, name]; writeSidebarState(scope + key, next); return next; });
  const choose = (label: string) => { tapFeedback(); if (label === group && open) { if (collapsed) setPeek(false); else onCollapse(); return; } setGroup(label); if (!open) setPeek(true); };
  const closeCommand = useCallback(() => { setCommand(false); searchButton.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    const key = (event: globalThis.KeyboardEvent) => {
      if (!matchMedia("(min-width: 768px)").matches) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setCommand((old) => !old); }
      if (event.key === "Escape") { if (command) { event.preventDefault(); event.stopImmediatePropagation(); closeCommand(); } else setPeek(false); }
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [command, closeCommand]);
  useEffect(() => { if (!collapsed) setPeek(false); }, [collapsed]);
  useEffect(() => {
    if (!peek) return;
    const outside = (event: PointerEvent) => { const target = event.target as HTMLElement; if (!root.current?.contains(target) && !target.closest?.("[role=dialog], [role=listbox], .spx-glass-select-menu")) setPeek(false); };
    window.addEventListener("pointerdown", outside, true);
    return () => window.removeEventListener("pointerdown", outside, true);
  }, [peek]);

  const unread = (name: string) => { const read = new Set(seen[name] ?? []); return (events[name] ?? []).filter((id) => !read.has(id)).length; };
  const total = (label: string) => groups.find((item) => item.label === label)?.entries.reduce((sum, entry) => sum + unread(entry.name), 0) ?? 0;
  const keys = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const list = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("[data-rail], [data-side-nav]")], index = list.indexOf(event.target as HTMLButtonElement);
    if (index < 0) return;
    event.preventDefault();
    list[(index + list.length + (event.key === "ArrowDown" ? 1 : -1)) % list.length].focus();
  };
  const row = (entry: SideEntry, child = false) => {
    const Icon = entry.icon, current = entry.name === active, news = unread(entry.name), kids = child ? [] : entry.children ?? [], down = expanded.includes(entry.name) || kids.some((item) => item.name === active);
    return (
      <div key={entry.name} className="ax-tree-item">
        <div className={"ax-tree-row" + (current ? " is-active" : "") + (child ? " is-child" : "")}>
          {current && <motion.i layoutId="ax-tree-on" className="ax-tree-on" transition={reduced ? { duration: 0 } : spring} />}
          {kids.length > 0 ? <button type="button" className="ax-tree-open" aria-label={(down ? "Recolher " : "Expandir ") + entry.name} aria-expanded={down} onClick={() => { tapFeedback(); save("expanded", setExpanded, entry.name); }}><ChevronRight size={14} style={{ rotate: down ? "90deg" : "0deg" }} /></button> : <span className="ax-tree-open" />}
          <button type="button" className="ax-tree-link" data-side-nav={entry.name} aria-current={current ? "page" : undefined} onClick={() => go(entry.name)}><span className={"ax-tree-icon" + (current ? " ax-ring" : "")}><Icon size={17} strokeWidth={1.6} /></span><span>{entry.name}</span>{news > 0 && <em aria-label={news + " novos"}>{news}</em>}</button>
          <button type="button" className={"ax-tree-pin" + (pinned.includes(entry.name) ? " is-on" : "")} aria-label={(pinned.includes(entry.name) ? "Desafixar " : "Fixar ") + entry.name} aria-pressed={pinned.includes(entry.name)} onClick={() => save("pinned", setPinned, entry.name)}><Pin size={12} /></button>
        </div>
        <AnimatePresence initial={false}>{down && kids.length > 0 && <motion.div className="ax-tree-kids" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={reduced ? { duration: 0 } : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }}>{kids.map((item) => row(item, true))}</motion.div>}</AnimatePresence>
      </div>
    );
  };
  const entries = groups.find((item) => item.label === group)?.entries ?? [], favorites = pinned.map((name) => pages.find((page) => page.name === name)).filter((entry): entry is SideEntry => Boolean(entry) && !entries.some((item) => item.name === entry!.name || item.children?.some((child) => child.name === entry!.name)));
  const host = root.current?.closest(".spx-liquid") ?? null;
  return (
    <>
      <aside ref={root} className={"ax-sidebar" + (open ? " is-open" : "") + (peek ? " is-peek" : "")} aria-label="Barra lateral" onKeyDown={keys}>
        <svg className="ax-sidebar-shape" aria-hidden="true"><path ref={shape} className="fill" /><path ref={edge} className="edge" /></svg>
        <nav className="ax-rail" aria-label="Navegação principal">
          <button type="button" className="ax-rail-logo" aria-label="SphexPay, ir para a Visão geral" onClick={() => go("Visão geral")}><BrandMark size={30} /></button>
          <div className="ax-rail-groups">{rail.map((label) => { const Icon = icons[label] ?? LayoutDashboard, on = label === group && open, here = label === home; return (
            <button type="button" key={label} data-rail={label} className={(on ? "is-open" : "") + (here ? " is-here" : "")} aria-label={label} aria-expanded={on} onClick={() => choose(label)}>
              <span className={on || (here && !open) ? "ax-ring" : ""}><Icon size={20} strokeWidth={1.6} /></span>{total(label) > 0 && !on && <em>{total(label)}</em>}<b>{label}</b>
            </button>); })}</div>
          <div className="ax-rail-end">
            {footer.map((entry) => { const Icon = entry.icon; return <button type="button" key={entry.name} className={entry.name === active ? "is-here" : ""} aria-label={entry.name} aria-current={entry.name === active ? "page" : undefined} onClick={() => go(entry.name)}><span className={entry.name === active ? "ax-ring" : ""}><Icon size={19} strokeWidth={1.6} /></span><b>{entry.name}</b></button>; })}
            <button type="button" aria-label={collapsed ? "Manter o menu aberto" : "Recolher barra lateral"} onClick={() => { tapFeedback(); setPeek(false); onCollapse(); }}><span>{collapsed ? <PanelLeftOpen size={18} strokeWidth={1.6} /> : <PanelLeftClose size={18} strokeWidth={1.6} />}</span><b>{collapsed ? "Manter aberto" : "Recolher"}</b></button>
            <ProfileMenu theme={theme} setTheme={setTheme} onAction={go} placement="sidebar" identity={real.identity} accounts={real.accounts} account={real.account} onAccount={real.onAccount} presentation={real.presentation} />
          </div>
        </nav>
        <div ref={body} className="ax-panel-body" inert={!open} aria-hidden={!open}>
          <button ref={searchButton} type="button" className="ax-panel-search" aria-label="Buscar ou ir para…" onClick={() => setCommand(true)}><Search size={17} /><span>Buscar ou ir para…</span><kbd>⌘K</kbd></button>
          {real.accounts.length > 1 && <GlassSelect label="Conta" className="spx-chip ax-panel-account" options={real.accounts} value={real.account} onChange={real.onAccount} />}
          <div className="ax-tree"><AnimatePresence mode="popLayout" initial={false}>
            <motion.div key={group} initial={reduced ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8, transition: { duration: 0.12 } }} transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}>
              <h3>{group}</h3>
              {group === "Criar" ? actions.map((item) => { const Icon = item.icon; return <div key={item.name} className="ax-tree-item"><div className="ax-tree-row"><span className="ax-tree-open" /><button type="button" className="ax-tree-link" data-side-nav={item.name} onClick={() => go(item.target)}><span className="ax-tree-icon"><Icon size={17} strokeWidth={1.6} /></span><span>{item.name}</span></button></div></div>; }) : entries.map((entry) => row(entry))}
              {favorites.length > 0 && <><h3>Fixados</h3>{favorites.map((entry) => row({ ...entry, children: undefined }))}</>}
            </motion.div>
          </AnimatePresence></div>
          <button type="button" className="ax-panel-today" aria-label="Hoje · vendas e saldo disponível" onClick={() => go("Vendas")}>
            <span><i /> Hoje<svg width="48" height="19" viewBox="0 0 48 19" aria-hidden="true"><path d={real.sparkline} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg></span><strong>{real.today}</strong><small><span>Saldo disponível</span> <b>{real.balance}</b></small>
          </button>
        </div>
      </aside>
      {host && createPortal(<CommandPalette open={command} close={closeCommand} host={host} rows={[]} onNavigate={go} onTransaction={() => {}} realPages={pages} realActions={real.actions} />, host)}
    </>
  );
}
