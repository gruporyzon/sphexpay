// A ilha abre no topo a cada venda e a barra corre até "Pago"; a notificação aparece no canto.
import { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, BanknoteArrowUp, Clock3, RotateCcw, Sun, Target, X } from "lucide-react";
import { closeEvent, useEvents, type AlertKind, type PanelEvent } from "./eventStore";
import { moneyText } from "./parts";

const icons: Record<AlertKind, typeof Sun> = { sale: ArrowUpRight, pix: Clock3, goal: Target, payout: BanknoteArrowUp, declined: X, refund: RotateCcw, day: Sun };
function useAutoClose(event: PanelEvent | null, after: number) {
  useEffect(() => {
    if (!event) return;
    const timer = setTimeout(() => closeEvent(event.id), after);
    return () => clearTimeout(timer);
  }, [event, after]);
}
const spring = { type: "spring", stiffness: 380, damping: 30, mass: 0.9 } as const;

export function PanelEvents({ privateTestView = false }: { privateTestView?: boolean } = {}) {
  const { island, toast } = useEvents(), reduced = useReducedMotion();
  useAutoClose(island, 5200);
  useAutoClose(toast, 5200);
  const Island = island && icons[island.kind], Toast = toast && icons[toast.kind];
  return (
    <>
      <div className="ax-island-area" aria-live="polite">
        <AnimatePresence>
          {island && Island && (
            <motion.aside key={island.id} className="ax-island" onClick={() => closeEvent(island.id)}
              initial={reduced ? { opacity: 0 } : { opacity: 0, scaleX: 0.34, scaleY: 0.3, y: -26, borderRadius: 60 }}
              animate={{ opacity: 1, scaleX: 1, scaleY: 1, y: 0, borderRadius: 34 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scaleX: 0.4, scaleY: 0.34, y: -22, transition: { duration: 0.28 } }}
              transition={reduced ? { duration: 0.15 } : spring}>
              <span className="ax-island-icon"><Island size={19} /></span>
              <span className="ax-island-copy"><small>{island.title}</small><b>{island.cents === undefined ? island.detail : moneyText(island.cents, island.currency)}</b></span>
              {island.cents !== undefined && <span className="ax-island-detail">{island.person && <b translate="no">{island.person}</b>}<span translate="no">{island.detail}</span></span>}
              {island.staged && !privateTestView && <span className="ax-mock is-dark">Simulação</span>}
              {island.kind === "sale" && <span className="ax-paybar" aria-hidden="true"><i /><b>Recebendo</b><u>Pago</u></span>}
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
      <div className="ax-toast-area" aria-live="polite">
        <AnimatePresence>
          {toast && Toast && (
            <motion.aside key={toast.id} className="ax-toast lq-glass" initial={reduced ? { opacity: 0 } : { opacity: 0, x: 40, scale: 0.96 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: reduced ? 0 : 30, transition: { duration: 0.2 } }} transition={spring}>
              <span className="ax-toast-icon"><Toast size={18} /></span>
              <span className="ax-toast-copy">{toast.staged && !privateTestView && <span className="ax-mock">Simulação</span>}<b>{toast.title}</b><small>{[toast.cents === undefined ? "" : moneyText(toast.cents, toast.currency), toast.detail].filter(Boolean).join(" · ")}</small></span>
              <button type="button" aria-label="Fechar aviso" onClick={() => closeEvent(toast.id)}><X size={15} /></button>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
