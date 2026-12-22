// Conexões: de cada forma de pagamento até cada produto. Quanto mais vendido, mais forte a linha.
// Tocar em um bloco acende só o caminho dele.
import { useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";

export type ConnectionNode = { key: string; name: string; badge: string; value?: string; cents: number };
export type ConnectionFlow = { from: string; to: string; cents: number };
const BLOCK = 54, GAP = 8;

function blocks(items: ConnectionNode[], height: number) {
  const usable = height - GAP * (items.length - 1), min = Math.min(46, usable / Math.max(1, items.length)), total = items.reduce((sum, item) => sum + item.cents, 0), free = usable - min * items.length;
  let y = 0;
  return items.map((item) => { const size = min + free * (total ? item.cents / total : 1 / items.length), block = { ...item, y, size }; y += size + GAP; return block; });
}

export function Connections({ from, to, flows, empty = false }: { from: ConnectionNode[]; to: ConnectionNode[]; flows: ConnectionFlow[]; empty?: boolean }) {
  const host = useRef<HTMLDivElement>(null), id = useId().replace(/:/g, ""), [size, setSize] = useState({ w: 0, h: 0 }), [picked, setPicked] = useState<string | null>(null);
  useLayoutEffect(() => {
    const node = host.current;
    if (!node) return;
    const measure = () => setSize((old) => (old.w === node.clientWidth && old.h === node.clientHeight ? old : { w: node.clientWidth, h: node.clientHeight }));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const drawing = useMemo(() => {
    const { w, h } = size;
    if (!w || !h) return null;
    const left = blocks(from, h), right = blocks(to, h), total = flows.reduce((sum, flow) => sum + flow.cents, 0) || 1, x0 = BLOCK + 3, x1 = w - BLOCK - 3, bend = (x1 - x0) / 2;
    const seenL = new Map<string, number>(), seenR = new Map<string, number>();
    const slot = (seen: Map<string, number>, key: string, block: { y: number; size: number }, count: number) => { const n = (seen.get(key) ?? 0) + 1; seen.set(key, n); return block.y + (block.size * (n - 0.5)) / count; };
    const lines = flows.flatMap((flow, index) => {
      const a = left.find((block) => block.key === flow.from), b = right.find((block) => block.key === flow.to);
      if (!a || !b) return [];
      const y0 = slot(seenL, a.key, a, flows.filter((f) => f.from === a.key).length), y1 = slot(seenR, b.key, b, flows.filter((f) => f.to === b.key).length);
      return [{ ...flow, index, width: empty ? 1.2 : 1.1 + Math.min(1.5, (flow.cents / total) * 4), path: `M${x0} ${y0}C${x0 + bend} ${y0} ${x1 - bend} ${y1} ${x1} ${y1}` }];
    });
    return { left, right, lines, x0, x1 };
  }, [size, from, to, flows, empty]);
  const active = picked && [...from, ...to].some((node) => node.key === picked) ? picked : null;
  const linked = (a: string, b: string) => active === a || active === b || flows.some((flow) => (flow.from === a || flow.to === b) && (flow.from === active || flow.to === active));
  const tone = (on: boolean) => (!active ? "" : on ? " is-lit" : " is-dim");
  const toggle = (key: string) => setPicked((old) => (old === key ? null : key));
  return (
    <div ref={host} className={"ax-flow" + (empty ? " is-empty" : "")}>
      {drawing && <>
        <svg width={size.w} height={size.h} aria-hidden="true">
          <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1={drawing.x0} x2={drawing.x1} y1="0" y2="0"><stop stopColor="#fff" stopOpacity=".1" /><stop offset=".45" stopColor="#fff" stopOpacity=".75" /><stop offset="1" stopColor="#fff" stopOpacity=".1" /></linearGradient></defs>
          {drawing.lines.map((line) => <path key={line.from + line.to} className={"wire" + tone(active === line.from || active === line.to)} d={line.path} stroke={`url(#${id})`} strokeWidth={line.width} />)}
          {drawing.lines.map((line) => <path key={line.from + line.to} className={"spark" + tone(active === line.from || active === line.to)} d={line.path} pathLength={100} style={{ "--t": 3.1 + (line.index % 4) * 0.55 + "s", "--d": -((line.index * 0.83) % 3.4) + "s" } as CSSProperties} />)}
        </svg>
        {drawing.left.map((block) => <button type="button" key={block.key} className={"node" + (active === block.key ? " is-on" : "")} aria-pressed={active === block.key} aria-label={`${block.name}, ${block.badge}`} style={{ top: block.y, height: block.size, left: 0 }} onClick={() => toggle(block.key)}>{block.badge}</button>)}
        {drawing.left.map((block) => <span key={block.key} className={"name" + tone(linked(block.key, ""))} style={{ top: block.y + block.size / 2, left: BLOCK + 10 }}>{block.name}</span>)}
        {drawing.right.map((block) => <button type="button" key={block.key} className={"node" + (active === block.key ? " is-on" : "")} aria-pressed={active === block.key} aria-label={`${block.name}, ${block.value ?? ""}`} style={{ top: block.y, height: block.size, right: 0 }} onClick={() => toggle(block.key)}><i>{block.badge}</i></button>)}
        {drawing.right.map((block) => <span key={block.key} className={"name is-right" + tone(linked("", block.key))} style={{ top: block.y + block.size / 2, right: BLOCK + 10 }}><b>{block.value}</b><small>{block.name}</small></span>)}
      </>}
    </div>
  );
}
