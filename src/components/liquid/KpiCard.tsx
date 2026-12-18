import { useEffect, useState, type CSSProperties } from "react";
import { animate, motion, useReducedMotion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
export function AnimatedNumber({
  value,
  format,
}: {
  value: number;
  format: (v: number) => string;
}) {
  const reduced = useReducedMotion(),
    [display, setDisplay] = useState(reduced ? value : 0);
  useEffect(() => {
    if (reduced) {
      setDisplay(value);
      return;
    }
    const a = animate(0, value, {
      duration: 0.6,
      ease: "easeOut",
      onUpdate: setDisplay,
    });
    return () => a.stop();
  }, [value, reduced]);
  return <span aria-label={format(value)}>{format(display)}</span>;
}
export function DotMatrix({values}: {values?:number[]}) {
  const reduced = useReducedMotion(),
    heights = values ? Array.from({length:12},(_,i)=>Math.round(7*Math.max(0,values[Math.round(i*Math.max(0,values.length-1)/11)]??0)/Math.max(1,...values))) : [1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7];
  return (
    <svg className="spx-dot-matrix" viewBox="0 0 96 56" aria-hidden="true">
      {heights.flatMap((height, col) =>
        Array.from({ length: 7 }, (_, row) => {
          const active = 7 - row <= height,
            edge = 7 - row === height;
          return (
            <motion.circle
              key={col + "-" + row}
              cx={4 + col * 8}
              cy={4 + row * 8}
              r="2.35"
              className={active ? (edge ? "dot-edge" : "dot-fill") : "dot-off"}
              initial={active && !reduced ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              transition={
                reduced
                  ? { duration: 0 }
                  : { delay: 0.16 + col * 0.047 + row * 0.008, duration: 0.25 }
              }
            />
          );
        }),
      )}
    </svg>
  );
}
type Props = {
  label: string;
  value: number;
  format: (v: number) => string;
  delta: number | null;
  matrix?: number[];
  period: string;
  icon?: LucideIcon;
  hero?: boolean;
  index?: number;
  note?: string;
};
export function KpiCard({
  label,
  value,
  format,
  delta,
  period,
  icon: Icon,
  hero,
  index = 0,
  note, matrix,
}: Props) {
  const reduced = useReducedMotion();
  return (
    <motion.article
      className={"spx-kpi " + (hero ? "spx-kpi-hero" : "")}
      initial={reduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.04 }}
      whileTap={reduced ? undefined : { scale: 0.98 }}
    >
      <header>
        <span>{label}</span>
        {Icon && !hero && <Icon size={17} />}
      </header>
      <div className="spx-kpi-inner">
        <div className="spx-kpi-value">
          <strong style={{"--spx-number-scale":1/(Math.max(7,format(value).length)*.65)} as CSSProperties}>
            <AnimatedNumber value={value} format={format} />
          </strong>
          {hero && <DotMatrix values={matrix} />}
        </div>
        <footer className={delta===null?"spx-no-comparison":undefined}>
          {delta === null ? <small>Sem comparação</small> : <span className={delta >= 0 ? "spx-positive" : "spx-negative"}>
            {delta >= 0 ? (
              <ArrowUpRight size={15} />
            ) : (
              <ArrowDownRight size={15} />
            )}{" "}
            {delta > 0 ? "+" : ""}
            {delta.toLocaleString("pt-BR",{maximumFractionDigits:1})}%
          </span>}
          <small>{note || period}</small>
        </footer>
      </div>
    </motion.article>
  );
}
