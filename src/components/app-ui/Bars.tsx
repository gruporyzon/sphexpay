// Barras do relatório: painel preto, a maior acesa na cor do tema. O dedo ou o mouse lê cada uma.
import { useState, type CSSProperties } from "react";

export function Bars({ values, labels, read, label }: { values: number[]; labels: string[]; read: (value: number) => string; label: string }) {
  const [active, setActive] = useState<number | null>(null), max = Math.max(...values, 0), peak = max ? values.indexOf(max) : -1, every = Math.max(1, Math.ceil(values.length / 10));
  const shown = active ?? (peak >= 0 ? peak : null);
  return (
    <div className="ax-bars" role="img" aria-label={`${label}. ${peak >= 0 ? `Maior: ${read(max)} em ${labels[peak]}.` : "Sem vendas no período."}`} onPointerLeave={() => setActive(null)} style={{ "--count": values.length } as CSSProperties}>
      <p className="ax-bars-read" aria-hidden="true">{shown === null ? "Sem vendas no período" : <><span>{labels[shown]}</span><b>{read(values[shown])}</b></>}</p>
      <div>{values.map((value, i) => (
        <span key={i} onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)} className={(i === shown ? "is-on" : "") + (i === peak ? " is-peak" : "")}>
          <u><i style={{ height: max ? Math.max(value ? 3 : 0, (value / max) * 100) + "%" : 0, animationDelay: Math.min(i, 30) * 22 + "ms" }} /></u>
          <small>{i % every === 0 ? labels[i] : ""}</small>
        </span>))}</div>
    </div>
  );
}
export function ShareList({ items }: { items: { label: string; value: string; share: number }[] }) {
  return <ul className="ax-shares">{items.map((item) => <li key={item.label}><span><b>{item.label}</b><em>{item.value}</em></span><u><i style={{ width: Math.max(2, item.share) + "%" }} /></u></li>)}</ul>;
}
