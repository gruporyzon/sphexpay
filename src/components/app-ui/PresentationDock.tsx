// Controle da apresentação, sempre à mão enquanto ela existe: contagem, pausa, próxima venda, ajustes e saída.
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, Pause, Play, SlidersHorizontal, X, Zap } from "lucide-react";
import { useStage } from "./presentationStore";
import { tapFeedback } from "../../lib/tapFeedback";

const minimizedKey = "spx-stage-dock-min";
export function useCountdown() {
  const nextAt = useStage((state) => state.nextAt), mode = useStage((state) => state.mode), [left, setLeft] = useState(0);
  useEffect(() => {
    if (!mode) { setLeft(0); return; }
    const tick = () => setLeft(Math.max(0, Math.ceil((nextAt - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [nextAt, mode]);
  return left;
}
export const clock = (seconds: number) => (seconds >= 60 ? Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0") : seconds + " s");

export function PresentationDock({ onSettings, onLeave }: { onSettings: () => void; onLeave: () => void }) {
  const staged = useStage((state) => state.staged), mode = useStage((state) => state.mode), start = useStage((state) => state.start), pause = useStage((state) => state.pause), drop = useStage((state) => state.dropNow), leave = useStage((state) => state.leave);
  const left = useCountdown(), reduced = useReducedMotion(), first = useRef(true);
  const [small, setSmall] = useState(() => { try { return sessionStorage.getItem(minimizedKey) === "1"; } catch { return false; } });
  useEffect(() => { if (first.current) { first.current = false; return; } try { sessionStorage.setItem(minimizedKey, small ? "1" : "0"); } catch { /* sem armazenamento */ } }, [small]);
  const act = (run: () => void) => () => { tapFeedback(); run(); };
  const visible = staged || mode === "alerts";
  return (
    <AnimatePresence>
      {visible && (
        <motion.div className={"ax-dock lq-glass" + (small ? " is-small" : "")} role="group" aria-label="Controle da apresentação" layout={!reduced}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduced ? 0 : 30 }} transition={{ type: "spring", stiffness: 420, damping: 34 }}>
          <button type="button" className="ax-dock-main" aria-label={small ? "Abrir o controle da apresentação" : "Recolher o controle da apresentação"} aria-expanded={!small} onClick={act(() => setSmall((value) => !value))}>
            <span className={"ax-dock-dot" + (mode ? " is-live" : "")}><i className="ax-ring" /></span>
            {small && <span className="ax-dock-word">Apresentação</span>}
            {!small && <span className="ax-dock-copy"><b>Apresentação</b><small>{mode === "panel" ? "Venda em " + clock(left) : mode === "alerts" ? "Avisos ligados" : "Pausada"}</small></span>}
            {!small && <ChevronDown size={14} />}
          </button>
          {!small && <>
            <button type="button" aria-label={mode ? "Pausar" : "Continuar"} onClick={act(() => (mode ? pause() : start("panel")))}>{mode ? <Pause size={17} /> : <Play size={17} />}</button>
            {mode === "panel" && <button type="button" aria-label="Fazer cair uma venda agora" onClick={act(drop)}><Zap size={17} /></button>}
            <button type="button" aria-label="Ajustes da apresentação" onClick={act(onSettings)}><SlidersHorizontal size={17} /></button>
            <button type="button" aria-label="Voltar aos meus números" onClick={act(() => { leave(); onLeave(); })}><X size={17} /></button>
          </>}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
