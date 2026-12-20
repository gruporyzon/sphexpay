import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { SideIcon } from "./sidebarModel";
import { ArrowDown, ArrowUp, ArrowUpRight, CreditCard, CornerDownLeft, Link2, Package, Search, Users, Wallet, X } from "lucide-react";
import { allPages, type SideEntry } from "./sidebarModel";
import { money, type Transaction } from "./model";

export type Result = { id: string; name: string; group: string; detail?: string; icon: SideIcon; target?: string; transaction?: Transaction };
const actions: Result[] = [
  { id: "action-link", name: "Criar link de pagamento", group: "Ações", icon: Link2, target: "Criar link de pagamento" },
  { id: "action-withdraw", name: "Sacar", group: "Ações", icon: Wallet, target: "Sacar" },
  { id: "action-product", name: "Novo produto", group: "Ações", icon: Package, target: "Novo produto" },
];
const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export function CommandPalette({ open, close, host, rows, onNavigate, onTransaction, realPages, realActions }: {
  open: boolean; close: () => void; host: Element | null; rows: Transaction[];
  realPages?:SideEntry[]; realActions?:Result[];
  onNavigate: (name: string) => void; onTransaction: (transaction: Transaction) => void;
}) {
  const id = useId(), input = useRef<HTMLInputElement>(null), list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState(""), [current, setCurrent] = useState(0);
  const reduced = useReducedMotion();
  const results = useMemo(() => {
    const pages = (realPages??allPages).map(page => ({ id: "page-" + page.name, name: page.name, group: "Páginas", icon: page.icon, target: page.name }));
    const txs = rows.map(row => ({ id: row.id, name: row.id + " · " + row.name, group: "Transações", icon: CreditCard, detail: money(row.amount) + " · " + row.status, transaction: row }));
    const clients = [...new Set(rows.map(row => row.name))].map(name => ({ id: "client-" + name, name, group: "Clientes", icon: Users, target: "Clientes · " + name }));
    const products = [...new Set(rows.map(row => row.product))].map(name => ({ id: "product-" + name, name, group: "Produtos", icon: Package, target: "Produtos · " + name }));
    const availableActions=realActions??actions;
    const source: Result[] = realPages ? [...pages,...availableActions] : query.trim() ? [...pages, ...availableActions, ...txs, ...clients, ...products] : [...availableActions, ...pages, ...txs.slice(0, 3)];
    const term = normalize(query.trim());
    return source.filter(item => normalize([item.name, item.group, item.detail ?? ""].join(" ")).includes(term));
  }, [rows, query,realPages,realActions]);
  useEffect(() => { if (open) { setQuery(""); setCurrent(0); input.current?.focus({ preventScroll: true }); } }, [open]);
  useEffect(() => {
    if (!open) return;
    const node = list.current?.querySelector('[data-command-index="' + current + '"]');
    node?.scrollIntoView({ block: "nearest" });
  }, [current, open]);
  const choose = (result: Result) => {
    close();
    if (result.transaction) onTransaction(result.transaction);
    else if (result.target) onNavigate(result.target);
  };
  function keys(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (results.length) setCurrent(index => (index + results.length + (e.key === "ArrowDown" ? 1 : -1)) % results.length);
    } else if (e.key === "Enter" && results[current]) {
      e.preventDefault(); choose(results[current]);
    } else if (e.key === "Escape" || e.key === "Tab") {
      e.preventDefault(); e.stopPropagation(); close();
    }
  }
  return host && createPortal(<AnimatePresence>{open && <motion.div className="spx-command-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close}>
    <motion.section className="spx-command-panel" role="dialog" aria-modal="true" aria-label="Paleta de comandos" onClick={e => e.stopPropagation()} initial={reduced ? false : { opacity: 0, scale: .96, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: .97 }} transition={reduced ? {duration: 0} : {type:"spring",stiffness:420,damping:34}}>
      <div className="spx-command-search"><Search size={22} /><input ref={input} autoComplete="off" spellCheck={false} placeholder="Buscar ou ir para…" aria-label="Buscar páginas, clientes, transações e produtos" role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls={id} aria-activedescendant={results[current] ? id + "-" + current : undefined} value={query} onChange={e => {setQuery(e.target.value);setCurrent(0);}} onKeyDown={keys} /><button type="button" className="spx-command-close" aria-label="Fechar busca" onClick={close}><span>Esc</span><X size={16}/></button></div>
      <div className="spx-command-results" ref={list} id={id} role="listbox" aria-label="Resultados da busca">
        {results.length ? results.map((result, index) => <div key={result.id}>
          {(index === 0 || results[index - 1].group !== result.group) && <div className="spx-command-group">{result.group}</div>}
          <div role="option" aria-selected={index === current} id={id + "-" + index} data-command-index={index} className="spx-command-result" onPointerMove={() => setCurrent(index)} onMouseDown={e=>e.preventDefault()} onClick={()=>choose(result)}>
            <result.icon size={18}/><div><span>{result.name}</span>{result.detail && <small>{result.detail}</small>}</div>{index === current && <ArrowUpRight size={15}/>}
          </div>
        </div>) : <div className="spx-command-empty">Nenhum resultado para “{query}”.</div>}
      </div>
      <footer><span><ArrowUp size={13}/><ArrowDown size={13}/> Navegar</span><span><CornerDownLeft size={13}/> Abrir</span><span>Esc Fechar</span></footer>
    </motion.section>
  </motion.div>}</AnimatePresence>, host);
}
