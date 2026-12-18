import { useEffect, useId, useState, type ReactNode, type HTMLAttributes } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

type TriggerProps = Pick<HTMLAttributes<HTMLButtonElement>, "onPointerEnter" | "onPointerLeave" | "onFocus" | "onBlur" | "aria-describedby">;
export function GlassTooltip({ label, children }: { label: string; children: (props: TriggerProps) => ReactNode }) {
  const id = useId();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!anchor) return;
    const timer = window.setTimeout(() => setVisible(true), 280);
    const hide = () => { setAnchor(null); setVisible(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") hide(); };
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    window.addEventListener("pointerdown", hide, true);
    window.addEventListener("keydown", key);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
      window.removeEventListener("pointerdown", hide, true);
      window.removeEventListener("keydown", key);
    };
  }, [anchor]);
  const hide = () => { setAnchor(null); setVisible(false); };
  const host = anchor?.closest(".spx-liquid");
  const rect = anchor?.getBoundingClientRect();
  return <>
    {children({
      onPointerEnter: e => { if (e.pointerType === "mouse") setAnchor(e.currentTarget); },
      onPointerLeave: hide,
      onFocus: e => { if (e.currentTarget.matches(":focus-visible")) setAnchor(e.currentTarget); },
      onBlur: hide,
      "aria-describedby": visible ? id : undefined,
    })}
    {host && rect && createPortal(<AnimatePresence>
      {visible && <motion.div id={id} role="tooltip" className="spx-glass-tooltip spx-glass-material"
        style={{ left: Math.min(rect.right + 10, window.innerWidth - 170), top: Math.max(20, Math.min(window.innerHeight - 20, rect.top + rect.height / 2)) }}
        initial={reduced ? false : { opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : .15 }}
      >{label}</motion.div>}
    </AnimatePresence>, host)}
  </>;
}
