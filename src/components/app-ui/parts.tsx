// Peças pequenas usadas em todos os módulos: valor em dinheiro que rola, luz líquida, variação e interruptor.
import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { attachLiquidLight } from "./liquidLight";
import { calmMotion } from "./appUi";

export function LiquidLight() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => (ref.current ? attachLiquidLight(ref.current) : undefined), []);
  return <canvas ref={ref} className="ax-light" aria-hidden="true" />;
}

const formatters = new Map<string, Intl.NumberFormat>();
export function moneyText(cents: number, currency = "BRL") {
  let formatter = formatters.get(currency);
  if (!formatter) { formatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency }); formatters.set(currency, formatter); }
  return formatter.format(cents / 100);
}
export function shortNumber(value: number) {
  const pt = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
  return value >= 1e6 ? pt(value / 1e6) + " mi" : value >= 1e3 ? pt(value / 1e3) + " mil" : pt(value);
}

// O número é escrito direto no texto, sem redesenhar a tela a cada quadro.
function useRolling(value: number, write: (value: number) => void) {
  const current = useRef(value), writer = useRef(write);
  writer.current = write;
  useLayoutEffect(() => {
    const from = current.current, delta = value - from;
    if (!delta || calmMotion() || document.hidden) { current.current = value; writer.current(value); return; }
    const start = performance.now(), length = 720;
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / length)), next = t === 1 ? value : Math.round(from + delta * (1 - (1 - t) ** 4));
      current.current = next;
      writer.current(next);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);
}

export function Money({ cents, currency = "BRL", className = "" }: { cents: number; currency?: string; className?: string }) {
  const whole = useRef<HTMLSpanElement>(null), part = useRef<HTMLSpanElement>(null), label = moneyText(cents, currency);
  const write = (value: number) => {
    const text = moneyText(value, currency), cut = text.lastIndexOf(",");
    if (whole.current) whole.current.textContent = text.slice(0, cut);
    if (part.current) part.current.textContent = text.slice(cut);
  };
  useRolling(cents, write);
  useLayoutEffect(() => write(cents), [currency]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <span className={"ax-money " + className} style={{ "--ax-len": label.length } as CSSProperties}>
      <span className="sr-only">{label}</span>
      <span aria-hidden="true"><span ref={whole} /><span ref={part} className="ax-cents" /></span>
    </span>
  );
}
export function Count({ value, format = (n: number) => n.toLocaleString("pt-BR") }: { value: number; format?: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useRolling(value, (next) => { if (ref.current) ref.current.textContent = format(next); });
  return <span className="ax-count" ref={ref} />;
}

export const deltaOf = (now: number, before: number) => (before > 0 ? Math.round((now / before - 1) * 100) : null);
export function Delta({ value }: { value: number | null }) {
  if (value === null) return null;
  return <em className={"ax-delta" + (value < 0 ? " is-down" : value === 0 ? " is-flat" : "")}>{(value > 0 ? "+" : value < 0 ? "−" : "") + Math.abs(value).toLocaleString("pt-BR")}%</em>;
}

export function Tile({ label, children, foot, icon, onClick, className = "" }: { label: string; children: ReactNode; foot?: ReactNode; icon?: ReactNode; onClick?: () => void; className?: string }) {
  const body = <><span className="ax-tile-label">{label}</span><strong className="ax-tile-value">{children}</strong>{foot && <small className="ax-tile-foot">{foot}</small>}{icon && <span className="ax-tile-icon" aria-hidden="true">{icon}</span>}</>;
  return onClick
    ? <button type="button" className={"ax-tile is-tap " + className} onClick={onClick}>{body}</button>
    : <div className={"ax-tile " + className}>{body}</div>;
}

export function Segments<V extends string>({ label, options, value, onChange }: { label: string; options: readonly { value: V; label: string }[]; value: V; onChange: (value: V) => void }) {
  const index = Math.max(0, options.findIndex((option) => option.value === value));
  return (
    <div className="ax-segments" role="group" aria-label={label} style={{ "--ax-n": options.length, "--ax-k": index } as CSSProperties}>
      <i aria-hidden="true" />
      {options.map((option) => <button type="button" key={option.value} aria-pressed={option.value === value} onClick={() => onChange(option.value)}>{option.label}</button>)}
    </div>
  );
}

export function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return <button type="button" role="switch" className="ax-switch" aria-label={label} aria-checked={checked} onClick={() => onChange(!checked)}><i className="ax-ring" /></button>;
}
