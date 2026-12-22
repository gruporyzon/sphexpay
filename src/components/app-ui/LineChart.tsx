import { useEffect, useRef, type KeyboardEvent } from "react";
import { LineChartView, type LineChartData } from "./lineChart";

export function LineChart({ data, label, className = "" }: { data: LineChartData; label: string; className?: string }) {
  const host = useRef<HTMLDivElement>(null), view = useRef<LineChartView | null>(null), signature = useRef("");
  useEffect(() => {
    if (!host.current) return;
    view.current = new LineChartView(host.current);
    signature.current = "";
    return () => { view.current?.destroy(); view.current = null; };
  }, []);
  useEffect(() => {
    // Só redesenha quando algum número muda de verdade.
    const next = JSON.stringify([data.values, data.previous, data.labels, data.end, data.open, data.minStep, data.axis(data.minStep), data.read(data.minStep)]);
    if (signature.current === next) return;
    signature.current = next;
    view.current?.set(data);
  }, [data]);
  const keys = (event: KeyboardEvent) => {
    const chart = view.current, last = data.values.length - 1;
    if (!chart) return;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      chart.read(chart.reading === null ? data.end : Math.max(0, Math.min(last, chart.reading + (event.key === "ArrowRight" ? 1 : -1))));
    }
    if (event.key === "Escape") chart.read(null);
  };
  const total = data.values.slice(0, data.end + 1).reduce((sum, value) => sum + value, 0);
  return <div ref={host} className={"ax-line " + className} role="img" tabIndex={0} aria-label={`${label}: ${data.read(total)} no período. Use as setas para ler cada ponto.`} onKeyDown={keys} onBlur={() => view.current?.read(null)} />;
}
