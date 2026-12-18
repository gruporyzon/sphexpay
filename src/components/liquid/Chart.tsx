import { useId, useState, useLayoutEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Activity, ArrowUpRight } from "lucide-react";
import { AnimatedNumber } from "./KpiCard";
import { money, number, type Currency } from "./model";
const hourLabels = [
  "00h",
  "02h",
  "04h",
  "06h",
  "08h",
  "10h",
  "12h",
  "14h",
  "16h",
  "18h",
  "20h",
  "22h",
];
function curve(points: number[][]) {
  return points.reduce((s, p, i) => {
    if (!i) return "M " + p.join(" ");
    const prev = points[i - 1],
      mid = (prev[0] + p[0]) / 2;
    return (
      s +
      " C " +
      mid +
      " " +
      prev[1] +
      ", " +
      mid +
      " " +
      p[1] +
      ", " +
      p.join(" ")
    );
  }, "");
}
export function Chart({
  data,
  comparison,
  currency,
  mode,
  onModeChange,
  period,
  days, axisLabels, formatValue,
}: {
  data: number[];
  comparison: number[];
  currency: Currency;
  mode: string;
  onModeChange: (mode: string) => void;
  period: string;
  days: number;
  axisLabels?: string[];
  formatValue?: (v:number,compact?:boolean)=>string;
}) {
  const id = useId(),
    reduced = useReducedMotion(),
    [active, setActive] = useState<number | null>(null),
    [width, setWidth] = useState(944),
    [compactTicks, setCompactTicks] = useState(() => matchMedia("(max-width: 479px)").matches),
    chartRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!chartRef.current) return;
    const node = chartRef.current,
      update = () => setWidth(Math.max(280, node.clientWidth - 36));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(node);
    const media = matchMedia("(max-width: 479px)");
    const sync = () => setCompactTicks(media.matches);
    media.addEventListener("change", sync);
    return () => {
      ro.disconnect();
      media.removeEventListener("change", sync);
    };
  }, []);
  const labels = axisLabels ?? (
    days === 1
      ? hourLabels
      : data.map((_, i) => {
          const day = new Date();
          day.setDate(
            day.getDate() -
              Math.round((days - 1) * (1 - i / Math.max(1,data.length - 1))),
          );
          return new Intl.DateTimeFormat("pt-BR", {
            day: "2-digit",
            month: "short",
          })
            .format(day)
            .replace(" de ", "/")
            .replace(".", "");
        }));
  // Reserve room for the longest date label, including the end-aligned last tick.
  const tickCount = Math.min(4, labels.length, Math.max(2, Math.floor((width - 82) / 75) + 1));
  const compactIndices = new Set(Array.from({ length: tickCount }, (_, i) =>
    Math.round((i * (labels.length - 1)) / Math.max(1, tickCount - 1)),
  ));
  const observedMax = Math.max(...data, ...comparison, 0),
    max = observedMax === 0 ? 1 : Math.max(4, Math.ceil(observedMax * 1.12 / 4) * 4),
    x = (i: number) => 62 + (i * (width - 82)) / Math.max(1,data.length - 1),
    y = (v: number) => 180 - (v / max) * 152;
  const points = data.map((v, i) => [x(i), y(v)]),
    other = comparison.map((v, i) => [x(i), y(v)]);
  const empty = observedMax === 0;
  const line = curve(points),
    compare = curve(other),
    format = (v: number) =>
      mode === "Transações" ? number(v) : (formatValue ? formatValue(v,true) : money(v, currency, true));
  return (
    <section className="spx-panel spx-chart">
      <div className="spx-panel-head">
        <div>
          <h2>Performance transacional</h2>
          <p>{period}</p>
        </div>
        <div className="spx-chart-legend">
          <span>
            <i />
            Atual
          </span>
          <span>
            <i />
            Anterior
          </span>
        </div>
        <div className="spx-chart-tabs">
          {["Receita", "Transações"].map((label) => (
            <button key={label} aria-pressed={mode === label} onClick={() => onModeChange(label)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="spx-chart-summary">
        <div className="spx-chart-icon">
          <Activity size={22} />
        </div>
        <div>
          <strong>
            <AnimatedNumber
              value={data.reduce((a, b) => a + b, 0)}
              format={(v) =>
                mode === "Transações" ? number(v) : (formatValue ? formatValue(v,true) : money(v, currency))
              }
            />
          </strong>
          {comparison.reduce((a,b)=>a+b,0)>0?<span className={data.reduce((a,b)=>a+b,0)>=comparison.reduce((a,b)=>a+b,0)?"spx-positive":"spx-negative"}>
            <ArrowUpRight size={14}/> {number((data.reduce((a,b)=>a+b,0)/comparison.reduce((a,b)=>a+b,0)-1)*100)}% <span>no período</span>
          </span>:<span>Sem base de comparação</span>}
        </div>
      </div>
      <div
        className={"spx-chart-content"+(empty?" spx-chart-is-empty":"")}
        ref={chartRef}
        onPointerLeave={() => setActive(null)}
      >
        <svg
          viewBox={`0 0 ${width} 210`}
          preserveAspectRatio="none"
          role="img"
          aria-label="Gráfico comparativo de performance"
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            if (empty) return;
            setActive(
              Math.min(
                data.length - 1,
                Math.max(
                  0,
                  Math.round(
                    ((((e.clientX - rect.left) / rect.width) * width - 62) /
                      (width - 82)) *
                      (data.length - 1),
                  ),
                ),
              ),
            );
          }}
        >
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor="var(--spx-green)"
                stopOpacity=".13"
              />
              <stop
                offset="100%"
                stopColor="var(--spx-green)"
                stopOpacity="0"
              />
            </linearGradient>
          </defs>
          {[0, 0.25, 0.5, 0.75, 1].map((v, i) => (
            <g key={v}>
              <line
                x1="62"
                x2={width - 20}
                y1={y(max * v)}
                y2={y(max * v)}
                className="spx-gridline"
              />
              {(i === 0 || observedMax > 0) && <text x="0" y={y(max * v) + 4} className="spx-axis">
                {i === 0
                  ? "0"
                  : mode === "Transações"
                    ? number(max * v)
                    : (formatValue ? formatValue(max*v,true) : money(max * v, currency, true)).replace(/\u00a0/g, " ")}
              </text>}
            </g>
          ))}
          <motion.path
            d={line + " L " + (width - 20) + " 180 L 62 180 Z"}
            fill={"url(#" + id + ")"}
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7 }}
          />
          <motion.path
            d={compare}
            stroke="var(--spx-chart-previous)"
            strokeWidth="1.5"
            fill="none"
            vectorEffect="non-scaling-stroke"
            initial={reduced ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.75 }}
          />
          <motion.path
            d={line}
            stroke="var(--spx-green)"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
            vectorEffect="non-scaling-stroke"
            initial={reduced ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.85, ease: "easeOut" }}
          />
          {labels.map((label, i) =>
            (compactTicks ? compactIndices.has(i) : i % Math.max(2,Math.ceil(labels.length/Math.max(2,Math.floor(width/75)))) === 0 || i === labels.length - 1) ? (
              <text
                key={i}
                x={x(i)}
                y="204"
                textAnchor={i === labels.length - 1 ? "end" : "middle"}
                className="spx-axis"
              >
                {label}
              </text>
            ) : null,
          )}
          {active !== null && (
            <g>
              <line
                x1={x(active)}
                x2={x(active)}
                y1="24"
                y2="180"
                stroke="var(--spx-muted)"
                strokeDasharray="4 4"
              />
              <circle
                cx={x(active)}
                cy={y(data[active])}
                r="4"
                fill="var(--spx-green)"
                stroke="var(--spx-panel)"
                strokeWidth="2"
              />
            </g>
          )}
        </svg>
        {empty && <div className="spx-chart-empty-note"><span>Sem movimentações no período</span><small>Os dados aparecem quando houver transações.</small></div>}
        {!empty && active !== null && (
          <div
            className="spx-chart-tooltip"
            style={{
              left: Math.min(73, Math.max(3, (x(active) / width) * 100)) + "%",
            }}
          >
            <small>{labels[active]}</small>
            <b>{format(data[active])}</b>
            <span>Anterior: {format(comparison[active])}</span>
          </div>
        )}
      </div>
    </section>
  );
}

