// Gráfico de duas linhas do app: período atual e anterior, transição suave entre períodos, trecho em
// andamento pontilhado e leitura com o dedo ou o mouse. Só desenha; os números chegam prontos.
import { calmMotion } from "./appUi";

const SAMPLES = 121, TOP = 14, BOTTOM = 28, RIGHT = 10;

// Passa pelos pontos sem criar picos nem valores negativos que não existem.
export function smooth(values: number[], samples = SAMPLES) {
  const k = values.length;
  if (k < 2) return Array<number>(samples).fill(values[0] || 0);
  const step = values.slice(1).map((value, i) => value - values[i]);
  const slope = values.map((_, i) => (i === 0 ? step[0] : i === k - 1 ? step[k - 2] : step[i - 1] * step[i] <= 0 ? 0 : (2 * step[i - 1] * step[i]) / (step[i - 1] + step[i])));
  return Array.from({ length: samples }, (_, j) => {
    const x = (j / (samples - 1)) * (k - 1), i = Math.min(k - 2, Math.floor(x)), t = x - i, a = t * t, b = a * t;
    return values[i] * (2 * b - 3 * a + 1) + slope[i] * (b - 2 * a + t) + values[i + 1] * (3 * a - 2 * b) + slope[i + 1] * (b - a);
  });
}
// Topo do eixo em três passos redondos.
export function niceTop(max: number, min = 1) {
  const part = Math.max(max / 3, min), power = 10 ** Math.floor(Math.log10(part));
  return 3 * power * ([1, 2, 2.5, 5, 10].find((q) => q * power >= part * 0.985 && (q !== 2.5 || power >= 10)) ?? 10);
}

export type LineChartData = {
  values: number[];
  previous: number[];
  labels: string[];
  /** Último ponto que já aconteceu; os seguintes ainda não existem. */
  end: number;
  /** O último ponto ainda está em andamento. */
  open: boolean;
  /** Menor passo do eixo (1 para contagem, 100 para centavos). */
  minStep: number;
  axis: (value: number) => string;
  read: (value: number) => string;
};
type Shape = { now: number[]; before: number[]; x: number; q: number };

const NS = "http://www.w3.org/2000/svg";
let ids = 0;

export class LineChartView {
  private svg: SVGSVGElement;
  private tip: HTMLSpanElement;
  private data?: LineChartData;
  private shape?: Shape;
  private frame = 0;
  private born = 0;
  private width = 0;
  private height = 0;
  private left = 46;
  private top = 1;
  private index: number | null = null;
  private pressed: { x: number; y: number } | null = null;
  private resize?: ResizeObserver;
  private abort = new AbortController();

  constructor(private host: HTMLElement) {
    const id = "ax-line-" + ++ids;
    this.svg = document.createElementNS(NS, "svg");
    this.svg.setAttribute("aria-hidden", "true");
    this.svg.innerHTML = `<defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="var(--ax-line)" stop-opacity=".3"/><stop offset="1" stop-color="var(--ax-line)" stop-opacity="0"/></linearGradient><clipPath id="${id}c"><rect y="-20" height="1200" width="0"/></clipPath></defs><g class="grid"></g><g clip-path="url(#${id}c)"><path class="area" fill="url(#${id})"/><path class="before"/><path class="now"/><path class="open"/></g><circle class="dot" r="4"/><g class="cursor"><path/><circle r="4"/><circle r="5"/></g>`;
    this.tip = document.createElement("span");
    this.tip.className = "ax-line-tip";
    this.tip.setAttribute("role", "status");
    host.append(this.svg, this.tip);
    if (typeof ResizeObserver !== "undefined") { this.resize = new ResizeObserver(() => this.measure()); this.resize.observe(host); }
    this.listen();
  }
  private $(selector: string) { return this.svg.querySelector(selector) as SVGElement; }
  private X = (f: number) => this.left + f * (this.width - this.left - RIGHT);
  private Y = (f: number) => TOP + (1 - f) * (this.height - TOP - BOTTOM);

  destroy() { cancelAnimationFrame(this.frame); this.resize?.disconnect(); this.abort.abort(); this.svg.remove(); this.tip.remove(); }
  set(data: LineChartData) { this.data = data; this.draw(true); }
  private measure() {
    if (this.host.clientWidth === this.width && this.host.clientHeight === this.height) return;
    this.draw(false);
  }
  private draw(animated: boolean) {
    const data = this.data, w = this.host.clientWidth, h = this.host.clientHeight;
    if (!data || !w || !h) return;
    this.width = w;
    this.height = h;
    this.top = niceTop(Math.max(0, ...data.values.slice(0, data.end + 1), ...data.previous), data.minStep);
    const ticks = [0, 1, 2, 3].map((i) => data.axis((this.top * i) / 3));
    this.left = Math.max(34, Math.max(...ticks.map((tick) => tick.length)) * 7.1 + 12);
    this.grid(ticks);
    const last = data.values.length - 1;
    const target: Shape = {
      now: smooth(data.values.slice(0, data.end + 1)).map((v) => v / this.top),
      before: data.previous.length ? smooth(data.previous).map((v) => v / this.top) : [],
      x: last ? data.end / last : 0,
      q: data.open && data.end ? (data.end - 1) / data.end : 1,
    };
    const birth = !this.shape && !calmMotion();
    const from: Shape = this.shape ?? { now: target.now.map((v) => v * 0.55), before: target.before.map((v) => v * 0.55), x: target.x, q: target.q };
    const start = performance.now(), mix = (a: number, b: number, k: number) => a + (b - a) * k, clip = this.$("clipPath rect");
    if (birth) { this.born = start; this.host.classList.add("is-born"); }
    cancelAnimationFrame(this.frame);
    const step = (now: number) => {
      const t = calmMotion() || !animated ? 1 : Math.max(0, Math.min(1, (now - start) / 620)), k = 1 - (1 - t) ** 4;
      const r = calmMotion() || !this.born ? 1 : Math.max(0, Math.min(1, (now - this.born) / 1250));
      const shape = (this.shape = { now: target.now.map((v, i) => mix(from.now[i], v, k)), before: target.before.map((v, i) => mix(from.before[i] ?? v, v, k)), x: mix(from.x, target.x, k), q: mix(from.q, target.q, k) });
      clip.setAttribute("width", String(r < 1 ? this.left + (w - this.left) * (1 - (1 - r) ** 3) : w + 40));
      if (r >= 1) this.host.classList.remove("is-born");
      this.paint(shape);
      if (t < 1 || r < 1) this.frame = requestAnimationFrame(step);
    };
    step(start);
    this.release();
  }
  private grid(ticks: string[]) {
    const group = this.$(".grid"), data = this.data!, last = data.labels.length - 1;
    group.replaceChildren();
    const add = (name: string, attrs: Record<string, string | number>, text?: string) => {
      const node = document.createElementNS(NS, name);
      for (const key in attrs) node.setAttribute(key, String(attrs[key]));
      if (text !== undefined) node.textContent = text;
      group.append(node);
    };
    ticks.forEach((tick, i) => {
      add("path", { d: `M${this.left} ${this.Y(i / 3)}H${this.width - RIGHT}`, style: `animation-delay:${i * 60}ms` });
      add("text", { x: this.left - 10, y: this.Y(i / 3) + 4, "text-anchor": "end" }, tick);
    });
    const longest = Math.max(...data.labels.map((label) => label.length)) * 7 + 26;
    const room = Math.max(1, Math.floor((this.width - this.left) / longest)), every = Math.max(1, Math.ceil(last / Math.max(1, room - 1)));
    data.labels.forEach((label, i) => {
      if (i % every || (i && i > last - every * 0.6 && i !== last)) return;
      const f = last ? i / last : 0;
      add("text", { x: this.X(f), y: this.height - 6, "text-anchor": i === 0 ? "start" : f > 0.97 ? "end" : "middle" }, label);
    });
  }
  private paint(shape: Shape) {
    const line = (points: number[][]) => points.map((p, i) => (i ? "L" : "M") + this.X(p[0]).toFixed(1) + " " + this.Y(p[1]).toFixed(1)).join("");
    const points = shape.now.map((v, i) => [(i / (SAMPLES - 1)) * shape.x, v]), cut = Math.max(1, Math.round(shape.q * (SAMPLES - 1)));
    this.$(".before").setAttribute("d", line(shape.before.map((v, i) => [i / (SAMPLES - 1), v])));
    this.$(".now").setAttribute("d", line(points.slice(0, cut + 1)));
    this.$(".open").setAttribute("d", cut < SAMPLES - 1 ? line(points.slice(cut)) : "");
    this.$(".area").setAttribute("d", shape.x ? line(points) + `L${this.X(shape.x)} ${this.Y(0)}L${this.X(0)} ${this.Y(0)}Z` : "");
    const end = points[SAMPLES - 1], dot = this.$(".dot");
    dot.setAttribute("cx", String(this.X(end[0])));
    dot.setAttribute("cy", String(this.Y(end[1])));
  }
  private release() { this.host.classList.remove("is-reading"); this.index = null; }
  read(index: number | null) {
    const data = this.data;
    if (!data || index === null) { this.release(); return; }
    const last = data.values.length - 1, j = Math.max(0, Math.min(last, index));
    if (j === this.index) return;
    this.index = j;
    const x = this.X(last ? j / last : 0), [rule, before, now] = Array.from(this.$(".cursor").children) as SVGElement[], has = j <= data.end;
    rule.setAttribute("d", `M${x} ${TOP - 4}V${this.Y(0)}`);
    before.style.display = data.previous.length ? "" : "none";
    before.setAttribute("cx", String(x));
    before.setAttribute("cy", String(this.Y((data.previous[j] ?? 0) / this.top)));
    now.setAttribute("cx", String(x));
    now.setAttribute("cy", String(this.Y((has ? data.values[j] : 0) / this.top)));
    now.style.display = has ? "" : "none";
    const part = (tag: string, text: string) => { const node = document.createElement(tag); node.textContent = text; return node; };
    this.tip.replaceChildren(part("small", data.labels[j]), part("b", has ? data.read(data.values[j]) : "Ainda não chegou"), ...(data.previous.length ? [part("i", "Antes " + data.read(data.previous[j] ?? 0))] : []));
    this.host.classList.add("is-reading");
    const half = this.tip.offsetWidth / 2;
    this.tip.style.left = Math.max(half, Math.min(this.width - half, x)) + "px";
  }
  get reading() { return this.index; }
  private listen() {
    const { signal } = this.abort, host = this.host;
    const at = (event: PointerEvent) => {
      const last = (this.data?.values.length ?? 1) - 1, box = host.getBoundingClientRect();
      this.read(Math.round(((event.clientX - box.left - this.left) / Math.max(1, this.width - this.left - RIGHT)) * last));
    };
    host.addEventListener("pointerdown", (event) => { this.pressed = { x: event.clientX, y: event.clientY }; at(event); }, { signal });
    host.addEventListener("pointermove", (event) => { if (event.pointerType === "mouse" || this.pressed) at(event); }, { signal });
    const end = () => { this.pressed = null; this.release(); };
    host.addEventListener("pointerup", (event) => { this.pressed = null; if (event.pointerType !== "mouse") this.release(); }, { signal });
    host.addEventListener("pointercancel", end, { signal });
    host.addEventListener("pointerleave", end, { signal });
  }
}
