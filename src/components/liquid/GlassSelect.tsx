import {
  useCallback, useEffect, useId, useLayoutEffect, useRef, useState,
  type ReactNode, type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";

type GlassOption<T extends string> = { value: T; label: string; icon?: ReactNode };
const spring = { type: "spring", stiffness: 420, damping: 30 } as const;
const margin = 12;
const gap = 8;

export function GlassSelect<T extends string>({
  label, value, options, onChange, icon, className = "",
}: {
  label: string;
  value: T;
  options: readonly GlassOption<T>[];
  onChange: (value: T) => void;
  icon?: ReactNode;
  className?: string;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const dragStart = useRef<number | null>(null);
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [mobile, setMobile] = useState(() => matchMedia("(max-width: 639px)").matches);
  const selected = Math.max(0, options.findIndex(option => option.value === value));
  const [active, setActive] = useState(selected);
  const [position, setPosition] = useState({ left: 0, top: 0, width: 220, maxHeight: 240, origin: "top left" });
  const positionMenu = useCallback(() => {
    const rect = trigger.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(Math.max(220, rect.width), window.innerWidth - margin * 2);
    const left = Math.min(Math.max(margin, rect.left), window.innerWidth - margin - width);
    const below = window.innerHeight - rect.bottom - gap - margin;
    const above = rect.top - gap - margin;
    const ideal = options.length * 40 + 14;
    const upward = below < ideal && above > below;
    const maxHeight = Math.max(0, upward ? above : below);
    const height = Math.min(ideal, maxHeight);
    const top = upward ? rect.top - gap - height : rect.bottom + gap;
    const originX = Math.max(0, Math.min(width, rect.left + rect.width / 2 - left));
    setPosition({ left, top, width, maxHeight, origin: originX + "px " + (upward ? "bottom" : "top") });
  }, [options.length]);
  const close = useCallback((restoreFocus = false) => {
    setOpen(false);
    setDragging(false);
    setDragOffset(0);
    dragStart.current = null;
    if (restoreFocus) trigger.current?.focus({ preventScroll: true });
  }, []);
  const show = (index = selected) => {
    positionMenu();
    setActive(index);
    setOpen(true);
  };
  useEffect(() => {
    const media = matchMedia("(max-width: 639px)");
    const sync = () => { setMobile(media.matches); positionMenu(); };
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, [positionMenu]);
  useLayoutEffect(() => {
    if (!open) return;
    list.current?.focus({ preventScroll: true });
  }, [open]);
  useLayoutEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!trigger.current?.contains(target) && !popup.current?.contains(target)) close();
    };
    const escape = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        close(true);
      }
    };
    const scroll = (e: Event) => {
      if (!(e.target instanceof Node && popup.current?.contains(e.target))) close();
    };
    window.addEventListener("pointerdown", outside, true);
    window.addEventListener("keydown", escape, true);
    window.addEventListener("scroll", scroll, true);
    window.addEventListener("resize", positionMenu);
    window.visualViewport?.addEventListener("resize", positionMenu);
    return () => {
      window.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("keydown", escape, true);
      window.removeEventListener("scroll", scroll, true);
      window.removeEventListener("resize", positionMenu);
      window.visualViewport?.removeEventListener("resize", positionMenu);
    };
  }, [open, close, positionMenu]);
  const choose = (index: number) => {
    const option = options[index];
    if (!option) return;
    onChange(option.value);
    if (mobile) navigator.vibrate?.(8);
    close(true);
  };
  const navigate = (event: KeyboardEvent<HTMLDivElement>) => {
    let next = active;
    switch (event.key) {
      case "ArrowDown": next = (active + 1) % options.length; break;
      case "ArrowUp": next = (active + options.length - 1) % options.length; break;
      case "Home": next = 0; break;
      case "End": next = options.length - 1; break;
      case "Enter": case " ": event.preventDefault(); choose(active); return;
      case "Escape": event.preventDefault(); event.stopPropagation(); close(true); return;
      case "Tab": close(true); return;
      default: return;
    }
    event.preventDefault();
    setActive(next);
    const node = list.current?.children[next] as HTMLElement | undefined;
    // Move only the scrollable menu, never the dashboard underneath.
    if (node && list.current) {
      const area = list.current;
      const bounds = node.getBoundingClientRect();
      const viewport = area.getBoundingClientRect();
      if (bounds.bottom > viewport.bottom) area.scrollTop += bounds.bottom - viewport.bottom;
      if (bounds.top < viewport.top) area.scrollTop -= viewport.top - bounds.top;
    }
  };
  const host = trigger.current?.closest(".spx-liquid");
  return (
    <>
      <button
        type="button" ref={trigger}
        className={"spx-glass-select " + className}
        aria-label={label} aria-haspopup="listbox" aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => open ? close(true) : show()}
        onKeyDown={event => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            if (!open) show();
          }
        }}
      >
        {icon}
        <span className="spx-glass-select-value">{options[selected]?.label}</span>
        <motion.span className="spx-glass-select-chevron" animate={{ rotate: open ? 180 : 0 }} transition={reduced ? {duration: 0} : spring}>
          <ChevronDown size={14} aria-hidden="true" />
        </motion.span>
      </button>
      {host && createPortal(
        <AnimatePresence>
          {open && (
            <motion.div className="spx-glass-select-layer" key={id}
              style={{ pointerEvents: mobile ? "auto" : "none" }}
            >
              {mobile && <motion.div className="spx-glass-select-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : .15 }} onClick={() => close(true)} />}
              <motion.section
                ref={popup}
                className={"spx-glass-select-menu spx-glass-material" + (mobile ? " spx-glass-select-sheet" : "")}
                style={mobile ? undefined : { left: position.left, top: position.top, width: position.width, maxHeight: position.maxHeight, transformOrigin: position.origin }}
                initial={reduced ? false : mobile ? { y: "100%", opacity: 0 } : { scale: .92, opacity: 0, filter: "blur(4px)" }}
                animate={{ scale: 1, opacity: 1, y: mobile ? dragOffset : 0, filter: "blur(0px)" }}
                exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { ...(mobile ? { y: "100%", opacity: 0 } : { scale: .92, opacity: 0, filter: "blur(4px)" }), transition: { duration: .15, ease: "easeIn" } }}
                transition={reduced || dragging ? { duration: 0 } : spring}
              >
                {mobile && <div className="spx-glass-select-handle" aria-hidden="true" onPointerDown={e => {
                  dragStart.current = e.clientY;
                  setDragging(true);
                  e.currentTarget.setPointerCapture(e.pointerId);
                }} onPointerMove={e => {
                  if (dragStart.current !== null) setDragOffset(Math.max(0, e.clientY - dragStart.current) * .85);
                }} onPointerUp={e => {
                  const distance = dragStart.current === null ? 0 : e.clientY - dragStart.current;
                  if (distance > 55) close(true);
                  else {
                    dragStart.current = null;
                    setDragging(false);
                    setDragOffset(0);
                  }
                }} onPointerCancel={() => {
                  dragStart.current = null;
                  setDragging(false);
                  setDragOffset(0);
                }}><i /></div>}
                {mobile && <div className="spx-glass-select-heading">{label}</div>}
                <div ref={list} id={id} className="spx-glass-select-options" role="listbox" aria-label={label} tabIndex={-1} aria-activedescendant={id + "-" + active} onKeyDown={navigate}>
                  {options.map((option, index) => (
                    <motion.div
                      key={option.value} id={id + "-" + index}
                      className="spx-glass-select-option" role="option" aria-selected={value === option.value}
                      onPointerMove={e => { if (e.pointerType === "mouse") setActive(index); }}
                      onClick={() => choose(index)}
                      initial={reduced ? false : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: reduced ? 0 : .15, delay: reduced ? 0 : index * .025 }}
                    >
                      {active === index && <motion.div className="spx-glass-select-highlight" layoutId={id + "-highlight"} transition={reduced ? { duration: 0 } : spring} />}
                      {option.icon && <span className="spx-glass-option-icon">{option.icon}</span>}
                      <span>{option.label}</span>
                      {value === option.value && <Check size={16} className="spx-glass-option-check" aria-hidden="true" />}
                    </motion.div>
                  ))}
                </div>
              </motion.section>
            </motion.div>
          )}
        </AnimatePresence>, host)}
    </>
  );
}
