// Luz líquida da carteira. Um único desenho pequeno (84x44) é feito por quadro e copiado para todos os
// cartões visíveis; fora da tela, com a aba escondida ou com movimento reduzido, nada roda.
import { calmMotion } from "./appUi";

const W = 84, H = 44, FRAME = 50;
type RGB = [number, number, number];
const palettes: Record<"blue" | "red", [RGB, RGB, RGB]> = {
  blue: [[7, 14, 170], [16, 62, 232], [0, 172, 214]],
  red: [[26, 8, 11], [158, 24, 30], [255, 104, 70]],
};
const bell = (a: number, b: number) => Math.exp((-a * a) / b);
const visible = new Set<HTMLCanvasElement>();
let source: HTMLCanvasElement | undefined, context: CanvasRenderingContext2D | null = null, image: ImageData | undefined;
let observer: IntersectionObserver | undefined, frame = 0, last = 0;

function paintSource(time: number) {
  if (!source) {
    source = document.createElement("canvas");
    source.width = W;
    source.height = H;
    context = source.getContext("2d");
    image = context?.createImageData(W, H);
  }
  if (!context || !image) return;
  const [dark, base, light] = palettes[document.documentElement.getAttribute("data-ax-tint") === "red" ? "red" : "blue"], data = image.data;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const p = i / W, q = j / H;
    const crest = 1.02 - 0.72 * bell(p - 0.8 - 0.03 * Math.sin(time * 0.7), 0.075) + 0.05 * Math.sin(time + p * 5);
    const ribbon = bell(q - crest, 0.045) * Math.min(1, Math.max(0, (p - 0.3) * 2.4));
    const spot = bell(p - 0.13 - 0.02 * Math.sin(time * 0.9), 0.022) * bell(q - 0.6 - 0.05 * Math.cos(time * 0.8), 0.07) * 0.85;
    const mix = Math.max(0, Math.min(1, 0.35 + 0.5 * Math.sin(p * 3.1 + time * 0.35) * (1 - q) + 0.35 * q));
    const glow = Math.min(1, ribbon + spot), k = (j * W + i) * 4;
    for (let c = 0; c < 3; c++) {
      const tone = dark[c] + (base[c] - dark[c]) * mix;
      data[k + c] = tone + (light[c] - tone) * glow;
    }
    data[k + 3] = 255;
  }
  context.putImageData(image, 0, 0);
}
function copy(canvas: HTMLCanvasElement) {
  if (canvas.width !== W * 4) { canvas.width = W * 4; canvas.height = H * 4; }
  const target = canvas.getContext("2d");
  if (!target || !source) return;
  target.imageSmoothingQuality = "high";
  target.drawImage(source, 0, 0, W * 4, H * 4);
}
function loop(now: number) {
  frame = 0;
  if (!visible.size || document.hidden) return;
  if (now - last >= FRAME) {
    last = now;
    paintSource(calmMotion() ? 2 : now / 1100);
    visible.forEach(copy);
  }
  if (!calmMotion()) wake();
}
function wake() { if (!frame && visible.size && !document.hidden) frame = requestAnimationFrame(loop); }
if (typeof document !== "undefined") document.addEventListener("visibilitychange", wake);

export function attachLiquidLight(canvas: HTMLCanvasElement) {
  if (typeof IntersectionObserver === "undefined") { visible.add(canvas); wake(); return () => { visible.delete(canvas); }; }
  observer ??= new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const node = entry.target as HTMLCanvasElement;
      if (entry.isIntersecting) { visible.add(node); last = 0; } else visible.delete(node);
    }
    wake();
  });
  observer.observe(canvas);
  return () => { observer?.unobserve(canvas); visible.delete(canvas); };
}
// Com movimento reduzido a imagem é fixa; ao trocar a cor é preciso redesenhar uma vez.
export function refreshLiquidLight() { last = 0; wake(); }
