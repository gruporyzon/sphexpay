// Abertura do app: um cartão feito de pontos de luz gira, vira gráfico, vira moeda e, com o painel pronto,
// os pontos passam pela pessoa e a tela aparece. Toque ou tecla pula.
import { useEffect, useRef, useState } from "react";
import { calmMotion } from "./appUi";

const N = 620, TURN = 1.02, FULL = Math.PI * 2, seenKey = "spx-opening-seen";
type Point = [number, number, number, number];
const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const fit = (list: Point[]) => Array.from({ length: N }, (_, i) => list[Math.floor((i * list.length) / N)]);
function shapes(random: () => number): Point[][] {
  const card: Point[] = [], w = 1.5, h = 0.95, r = 0.17;
  for (let i = 0; i < 230; i++) {
    const t = (i / 230) * 2 * (w + h);
    let x: number, y: number;
    if (t < w) { x = t - w / 2; y = -h / 2; } else if (t < w + h) { x = w / 2; y = t - w - h / 2; } else if (t < 2 * w + h) { x = w / 2 - (t - w - h); y = h / 2; } else { x = -w / 2; y = h / 2 - (t - 2 * w - h); }
    const ax = w / 2 - r, ay = h / 2 - r;
    if (Math.abs(x) > ax && Math.abs(y) > ay) { const a = Math.atan2(Math.abs(y) - ay, Math.abs(x) - ax); x = Math.sign(x) * (ax + Math.cos(a) * r); y = Math.sign(y) * (ay + Math.sin(a) * r); }
    card.push([x, y, 0, 1]);
  }
  for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) card.push([-0.57 + i * 0.031, -0.2 + j * 0.031, 0.03, 1]);
  for (let g = 0; g < 4; g++) for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) card.push([-0.57 + g * 0.3 + i * 0.06, 0.13 + k * 0.012, 0.02, 0.95]);
  for (let i = 0; i < 44; i++) card.push([-0.57 + i * 0.0135, 0.31, 0.02, 0.6]);
  while (card.length < N) card.push([(random() - 0.5) * 1.42, (random() - 0.5) * 0.86, -0.02, 0.2]);
  const bars: Point[] = [];
  [0.3, 0.46, 0.38, 0.62, 0.54, 0.8, 1.02].forEach((a, b) => { const n = Math.round(a * 112); for (let i = 0; i < n; i++) bars.push([-0.69 + b * 0.23 + ((i % 5) - 2) * 0.024, 0.5 - (a * (Math.floor(i / 5) + 0.5)) / Math.ceil(n / 5), 0, b === 6 ? 1 : 0.34 + b * 0.07]); });
  for (let i = 0; i < 70; i++) bars.push([-0.76 + i * 0.022, 0.55, 0, 0.28]);
  const coin: Point[] = [];
  for (let i = 0; i < 300; i++) { const a = (i / 150) * FULL; coin.push([Math.cos(a) * 0.56, Math.sin(a) * 0.56, i < 150 ? 0.045 : -0.045, 1]); }
  for (let i = 0; i < 90; i++) { const a = (i / 90) * FULL; coin.push([Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0.045, 0.3]); }
  const check = [[-0.21, 0.02], [-0.05, 0.18], [0.24, -0.16]];
  for (let i = 0; i < 150; i++) { const t = (i % 50) / 49, k = t < 0.38 ? 0 : 1, u = k ? (t - 0.38) / 0.62 : t / 0.38, f = (Math.floor(i / 50) - 1) * 0.024; coin.push([check[k][0] + (check[k + 1][0] - check[k][0]) * u + f * 0.7, check[k][1] + (check[k + 1][1] - check[k][1]) * u + f * 0.7, 0.05, 1]); }
  return [card, fit(bars), fit(coin)];
}
const ease = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t * t * t * (t * (t * 6 - 15) + 10));

export function openingPending() {
  if (calmMotion()) return false;
  try { return sessionStorage.getItem(seenKey) !== "1"; } catch { return false; }
}

export function LightOpening({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), leave = useRef(false), finish = useRef(onDone), [out, setOut] = useState(false);
  finish.current = onDone;
  useEffect(() => { if (ready) leave.current = true; }, [ready]);
  useEffect(() => {
    const node = canvas.current, ctx = node?.getContext("2d");
    if (!node || !ctx) { finish.current(); return; }
    const random = seeded(41), forms = shapes(random), dark = document.documentElement.getAttribute("data-theme") === "dark" || document.documentElement.dataset.spxLiquidTheme === "dark";
    const dots = Array.from({ length: N }, () => ({ a: random() * FULL, d: 1.6 + random() * 2.2, z: (random() - 0.5) * 2.4, at: random(), k: random() * FULL }));
    let frame = 0, start = 0, end = 0, done = false;
    const close = () => { if (done) return; done = true; cancelAnimationFrame(frame); try { sessionStorage.setItem(seenKey, "1"); } catch { /* sem armazenamento */ } finish.current(); };
    const skip = () => { leave.current = true; start = Math.min(start, performance.now() - 1700); };
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      const w = node.clientWidth, h = node.clientHeight, scale = Math.min(2, devicePixelRatio || 1);
      if (!w || !h) return;
      if (node.width !== Math.round(w * scale) || node.height !== Math.round(h * scale)) { node.width = Math.round(w * scale); node.height = Math.round(h * scale); }
      start ||= now;
      const t = (now - start) / 1000;
      if (!end && leave.current && t > 1.7) { end = now; setOut(true); }
      const s = end ? (now - end) / 620 : 0;
      if (s >= 1) { close(); return; }
      const c = t < 0.62 ? 0 : (t - 0.62) / TURN + 0.0001, ci = Math.floor(c), A = forms[ci % 3], B = forms[(ci + 1) % 3], size = Math.min(w * 0.4, h * 0.24, 260);
      const spin = ease((c - ci - 0.42) / 0.58), gy = -0.5 + 0.55 * Math.sin(t * 1.25) + spin * FULL * (ci % 2 ? -1 : 1), gx = -0.2 + 0.1 * Math.sin(t * 0.9);
      const cy = Math.cos(gy), sy = Math.sin(gy), cx = Math.cos(gx), sx = Math.sin(gx), exit = ease(s * 1.05);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = dark ? "#fff" : "#0b0b0d";
      for (let i = 0; i < N; i++) {
        const p = dots[i], a = A[i], b = B[i], m = ease((c - ci - 0.42 - p.at * 0.16) / 0.42), q = ease((t - p.at * 0.24) / 0.62), loose = Math.sin(m * Math.PI);
        let X = a[0] + (b[0] - a[0]) * m + Math.cos(p.k) * loose * 0.2, Y = a[1] + (b[1] - a[1]) * m + Math.sin(p.k) * loose * 0.2, Z = a[2] + (b[2] - a[2]) * m + loose * Math.sin(p.k * 2) * 0.3, light = a[3] + (b[3] - a[3]) * m;
        if (q < 1) { const f = 1 - q; X += Math.cos(p.a + f * 2) * p.d * f; Y += Math.sin(p.a + f * 2) * p.d * f; Z += p.z * f; light *= q; }
        const x1 = X * cy + Z * sy, z1 = -X * sy + Z * cy, y1 = Y * cx - z1 * sx, z2 = Y * sx + z1 * cx + (exit ? exit * (2.1 + p.at * 1.6) : 0), view = 2.7 / (2.7 - z2);
        if (view <= 0 || view > 26) continue;
        const px = w / 2 + x1 * size * view, py = h * 0.47 + y1 * size * view;
        if (px < -20 || py < -20 || px > w + 20 || py > h + 20) continue;
        ctx.globalAlpha = Math.max(0.05, Math.min(1, light * (0.86 + z2 * 0.5) * (0.88 + 0.12 * Math.sin(t * 5 + p.k)))) * (1 - exit * exit);
        ctx.beginPath();
        ctx.arc(px, py, Math.min(4.6, (0.78 + light * 0.62) * view * (1 + exit)), 0, FULL);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    frame = requestAnimationFrame(draw);
    window.addEventListener("keydown", skip);
    node.addEventListener("pointerdown", skip);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("keydown", skip); node.removeEventListener("pointerdown", skip); };
  }, []);
  return <div className={"ax-opening" + (out ? " is-out" : "")} role="status" aria-label="Abrindo o painel"><canvas ref={canvas} aria-hidden="true" /></div>;
}
