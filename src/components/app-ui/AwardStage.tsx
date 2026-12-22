// Premiações: vitrine 3D das placas (arraste, toque ou setas) e a cena de conquista.
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronLeft, ChevronRight, LockKeyhole, Target, X } from "lucide-react";
import { calmMotion } from "./appUi";
import { Money, moneyText, shortNumber } from "./parts";
import { revenueAwards } from "../../config/revenueAwards";
import { uiLocale } from "../../i18n/localeStore";
import { useStage } from "./presentationStore";
import { useLiveSales } from "../../hooks/useLiveSales";
import { useActiveSeller } from "../../hooks/useActiveSeller";

const colors: Record<string, string> = { "10k": "#9fb4d8", "100k": "#3f6bff", "500k": "#d9a441", "1m": "#a9b6cc", "5m": "#c9c4ff" };
export const awardArt = (id: string) => `/premiacoes/palco/${id === "5m" ? "5m-plus" : id}.webp`;
const color = (id: string) => colors[id] ?? "#9fb4d8";
const dust = Array.from({ length: 12 }, (_, i) => ({ left: 18 + ((i * 37) % 64) + "%", "--t": 3.2 + ((i * 7) % 5) * 0.6 + "s", "--d": -((i * 1.37) % 5) + "s", "--v": 2 + (i % 3) + "px" }) as CSSProperties);

function Showcase({ selected, soldCents, onSelect, onOpen }: { selected: number; soldCents: number; onSelect: (index: number) => void; onOpen: (index: number) => void }) {
  const host = useRef<HTMLDivElement>(null), cards = useRef<(HTMLButtonElement | null)[]>([]), motion = useRef({ at: selected, goal: selected, frame: 0 }), press = useRef<{ x: number; at: number; moved: boolean } | null>(null), last = revenueAwards.length - 1;
  const place = useCallback(() => {
    const wide = Math.min(1.7, Math.max(1, (host.current?.clientWidth ?? 390) / 560));
    cards.current.forEach((card, i) => {
      if (!card) return;
      const d = i - motion.current.at, near = Math.min(1, Math.abs(d)), side = Math.sign(d);
      card.style.transform = `translateX(${side * (near * 128 + Math.max(0, Math.abs(d) - 1) * 88) * wide}px) scale(${1 - near * 0.42}) rotateY(${-side * near * 42}deg)`;
      card.style.zIndex = String(20 - Math.round(Math.abs(d) * 4));
      card.style.opacity = Math.abs(d) > (wide > 1.2 ? 3.4 : 2.4) ? "0" : String(1 - near * 0.5);
      card.classList.toggle("is-center", near < 0.5);
    });
  }, []);
  const glide = useCallback((goal: number) => {
    const state = motion.current;
    state.goal = goal;
    let speed = 0, before = performance.now();
    cancelAnimationFrame(state.frame);
    const step = (now: number) => {
      const time = Math.min(0.032, (now - before) / 1000);
      before = now;
      speed += (170 * (goal - state.at) - 19 * speed) * time;
      state.at += speed * time;
      if (calmMotion() || (Math.abs(goal - state.at) < 0.002 && Math.abs(speed) < 0.02)) state.at = goal; else state.frame = requestAnimationFrame(step);
      place();
    };
    step(before);
  }, [place]);
  useEffect(() => { const state = motion.current; place(); const resize = () => place(); window.addEventListener("resize", resize); return () => { window.removeEventListener("resize", resize); cancelAnimationFrame(state.frame); }; }, [place]);
  useEffect(() => { if (!press.current && motion.current.goal !== selected) glide(selected); }, [selected, glide]);
  const down = (event: PointerEvent) => { press.current = { x: event.clientX, at: motion.current.at, moved: false }; cancelAnimationFrame(motion.current.frame); };
  const move = (event: PointerEvent) => {
    const now = press.current;
    if (!now) return;
    const distance = event.clientX - now.x;
    if (!now.moved && Math.abs(distance) < 7) return;
    if (!now.moved) { now.moved = true; try { host.current?.setPointerCapture(event.pointerId); } catch { /* ponteiro já solto */ } }
    motion.current.at = Math.max(-0.35, Math.min(last + 0.35, now.at - distance / 130));
    place();
  };
  const up = (event: PointerEvent) => {
    const now = press.current;
    if (!now) return;
    press.current = null;
    if (now.moved) { const goal = Math.max(0, Math.min(last, Math.round(motion.current.at))); glide(goal); onSelect(goal); return; }
    const card = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-award]"), index = card ? Number(card.dataset.award) : motion.current.goal;
    glide(index);
    if (index === selected && card) onOpen(index); else onSelect(index);
  };
  const keys = (event: KeyboardEvent) => { if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); onSelect(Math.max(0, Math.min(last, selected + (event.key === "ArrowRight" ? 1 : -1)))); } };
  const progress = Math.min(100, (soldCents / (revenueAwards[selected].target * 100)) * 100);
  return (
    <div className="ax-showcase" ref={host} style={{ "--award": color(revenueAwards[selected].id) } as CSSProperties} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { press.current = null; glide(selected); }} onKeyDown={keys}>
      <div className="glow" /><svg className="base" viewBox="0 0 300 74" aria-hidden="true"><ellipse cx="150" cy="37" rx="132" ry="29" /><ellipse className="done" cx="150" cy="37" rx="132" ry="29" pathLength={100} style={{ strokeDasharray: Math.max(progress, 0.01) + " 100" }} /></svg>
      <div className="dust" aria-hidden="true">{dust.map((style, i) => <s key={i} style={style} />)}</div>
      <div className="cards">{revenueAwards.map((award, i) => (
        <button type="button" key={award.id} ref={(node) => { cards.current[i] = node; }} data-award={i} aria-label={`${award.name}${soldCents >= award.target * 100 ? ", conquistada" : ""}`} aria-pressed={i === selected} className={soldCents >= award.target * 100 ? "is-won" : ""} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); if (i === selected) onOpen(i); else onSelect(i); } }}>
          <span><img src={awardArt(award.id)} alt="" draggable={false} width={320} height={450} /><i style={{ WebkitMaskImage: `url(${awardArt(award.id)})`, maskImage: `url(${awardArt(award.id)})` }} /></span>
        </button>))}</div>
      <button type="button" className="arrow is-left" aria-label="Placa anterior" disabled={!selected} onPointerDown={(event) => event.stopPropagation()} onClick={() => onSelect(selected - 1)}><ChevronLeft size={20} /></button>
      <button type="button" className="arrow is-right" aria-label="Próxima placa" disabled={selected === last} onPointerDown={(event) => event.stopPropagation()} onClick={() => onSelect(selected + 1)}><ChevronRight size={20} /></button>
    </div>
  );
}

function confetti(canvas: HTMLCanvasElement, tone: string) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  const scale = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight, tones = [tone, "#ffffff", "#ffd978", tone, "#9fd0ff"];
  canvas.width = w * scale; canvas.height = h * scale; ctx.scale(scale, scale);
  const pieces = Array.from({ length: 150 }, (_, i) => { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.5, v = 260 + Math.random() * 620; return { x: w / 2, y: h * 0.4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, vr: (Math.random() - 0.5) * 12, s: 3 + Math.random() * 5, c: tones[i % 5], flat: i % 4 }; });
  let frame = 0, before = performance.now();
  const start = before, step = (now: number) => {
    const d = Math.min(0.033, (now - before) / 1000), life = (now - start) / 1000;
    before = now;
    ctx.clearRect(0, 0, w, h);
    for (const p of pieces) {
      p.vx *= 1 - 1.5 * d; p.vy += (520 - p.vy * 1.3) * d; p.x += p.vx * d + Math.sin(life * 3 + p.r) * 0.5; p.y += p.vy * d; p.r += p.vr * d;
      ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, (4.4 - life) / 1.2)); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
      if (p.flat) { const tall = p.s * 1.9 * Math.abs(Math.cos(p.r * 1.7)) + 0.6; ctx.fillRect(-p.s / 2, -tall / 2, p.s, tall); } else { ctx.beginPath(); ctx.arc(0, 0, p.s / 2.4, 0, 7); ctx.fill(); }
      ctx.restore();
    }
    if (life < 4.4) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
}
export function AwardScene({ awardId, preview = false, action, onClose }: { awardId: string; preview?: boolean; action?: { label: string; run: () => void }; onClose: () => void }) {
  const award = revenueAwards.find((item) => item.id === awardId) ?? revenueAwards[0], canvas = useRef<HTMLCanvasElement>(null), button = useRef<HTMLButtonElement>(null), close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null, keys = (event: globalThis.KeyboardEvent) => { if (event.key === "Escape") { event.stopPropagation(); close.current(); } };
    window.addEventListener("keydown", keys, true);
    button.current?.focus({ preventScroll: true });
    let clear = () => {};
    const timer = setTimeout(() => { if (canvas.current && !calmMotion()) clear = confetti(canvas.current, color(award.id)); }, calmMotion() ? 80 : 1250);
    return () => { window.removeEventListener("keydown", keys, true); clearTimeout(timer); clear(); opener?.focus?.({ preventScroll: true }); };
  }, [award.id]);
  return createPortal(
    <section className="ax-award-scene" role="dialog" aria-modal="true" aria-label={preview ? "Como vai ser" : "Placa conquistada"} style={{ "--award": color(award.id) } as CSSProperties}>
      <div className="rays" /><i className="ring" /><i className="ring" style={{ "--d": ".16s" } as CSSProperties} /><i className="ring" style={{ "--d": ".32s" } as CSSProperties} />
      <div className="plaque"><img src={awardArt(award.id)} alt={award.name} /><i style={{ WebkitMaskImage: `url(${awardArt(award.id)})`, maskImage: `url(${awardArt(award.id)})` }} /></div>
      <i className="flash" /><canvas ref={canvas} aria-hidden="true" />
      <div className="words"><small>{preview ? "Como vai ser" : "Placa conquistada"}</small><h1 aria-label={award.name}>{[...award.name].map((letter, i) => <span key={i} aria-hidden="true" style={{ "--i": i } as CSSProperties}>{letter === " " ? "\u00a0" : letter}</span>)}</h1><p>{preview ? `Quando você passar de ${moneyText(award.target * 100)} em vendas, esta placa é sua.` : `Você passou de ${moneyText(award.target * 100)} em vendas.`}</p></div>
      <div className="actions">{action && <button type="button" className="ax-button" onClick={() => { close.current(); action.run(); }}>{action.label}</button>}<button type="button" ref={button} className="ax-button is-glass" onClick={() => close.current()}><X size={16} />Fechar</button></div>
    </section>, document.body);
}
/** Placa alcançada durante a apresentação: a cena aparece em qualquer módulo. */
export function StageAwardWatcher() {
  const award = useStage((state) => state.award), clear = useStage((state) => state.clearAward);
  return award ? <AwardScene key={award} awardId={award} onClose={clear} /> : null;
}

const lastMonth = { preset: "30d" } as const;
const seenKey = (user: string) => "spx-awards-seen-" + user;
export function AwardStage({ soldCents, userId, celebrate, requested, onRequest }: { soldCents: number; userId: string; celebrate: boolean; requested: (id: string) => { label: string; editable: boolean } | null; onRequest: ((id: string) => void) | null }) {
  const { sellerId } = useActiveSeller(), pace = useLiveSales(sellerId, lastMonth), stageSales = useStage((state) => (state.staged ? state.sales : null));
  const monthCents = stageSales ? stageSales.reduce((sum, sale) => sum + (sale.t > Date.now() - 30 * 86_400_000 ? sale.brl : 0), 0) : pace.loading ? 0 : pace.sales.reduce((sum, row) => sum + (row.status === "approved" && row.currency === "BRL" ? row.amountCents : 0), 0);
  const won = revenueAwards.filter((award) => soldCents >= award.target * 100).length, next = Math.min(revenueAwards.length - 1, won);
  const [selected, setSelected] = useState(next), [scene, setScene] = useState<{ id: string; preview: boolean } | null>(null), touched = useRef(false);
  useEffect(() => { if (!touched.current) setSelected(next); }, [next]);
  useEffect(() => {
    if (!celebrate) return;
    // Na primeira visita só anota o que já foi conquistado; depois, cada placa nova ganha a cena uma vez.
    try {
      const key = seenKey(userId), seen = localStorage.getItem(key);
      if (seen !== null && won > Number(seen)) setScene({ id: revenueAwards[won - 1].id, preview: false });
      localStorage.setItem(key, String(Math.max(won, Number(seen) || 0)));
    } catch { /* sem armazenamento */ }
  }, [celebrate, userId, won]);
  const pick = (index: number) => { touched.current = true; setSelected(index); };
  const award = revenueAwards[selected], target = award.target * 100, mine = soldCents >= target, progress = Math.min(100, (soldCents / target) * 100), order = requested(award.id);
  const base = won ? revenueAwards[won - 1].target * 100 : 0, segment = won < revenueAwards.length ? Math.min(1, Math.max(0, (soldCents - base) / (revenueAwards[won].target * 100 - base))) : 0;
  const line = won >= revenueAwards.length ? 1 : Math.max(0, (won - 1 + (won ? segment : 0)) / (revenueAwards.length - 1));
  const missing = won < revenueAwards.length ? revenueAwards[won].target * 100 - soldCents : 0, months = monthCents ? Math.max(1, Math.ceil(missing / monthCents)) : null;
  const canRequest = mine && onRequest && (!order || order.editable);
  return (
    <div className="ax-awards" style={{ "--award": color(award.id) } as CSSProperties}>
      <Showcase selected={selected} soldCents={soldCents} onSelect={pick} onOpen={() => setScene({ id: award.id, preview: !mine })} />
      <div className="ax-award-copy">
        <span className="state">{mine ? <Check size={14} /> : selected === next ? <Target size={14} /> : <LockKeyhole size={14} />}{order ? order.label : mine ? "Conquistada" : selected === next ? "Próxima placa" : "Bloqueada"}</span>
        <h2>{award.name}</h2>
        <p>{mine ? award.description : <>Faltam <b>{moneyText(target - soldCents, "BRL")}</b> · {progress.toLocaleString(uiLocale(), { maximumFractionDigits: 1 })}%</>}</p>
        <div className="ax-award-bar" role="progressbar" aria-label={`Progresso para ${award.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}><i style={{ width: progress + "%" }} /></div>
      </div>
      <div className="ax-award-line" style={{ "--n": revenueAwards.length, "--w": line } as CSSProperties}><i aria-hidden="true" />{revenueAwards.map((item, i) => <button type="button" key={item.id} aria-pressed={i === selected} aria-label={item.name} className={soldCents >= item.target * 100 ? "is-won" : ""} onClick={() => pick(i)}><u><Check size={12} strokeWidth={3} /></u><span>{item.name.replace("Sphex ", "")}</span></button>)}</div>
      <div className="ax-tiles is-three">
        <div className="ax-tile"><span className="ax-tile-label">Já vendido</span><strong className="ax-tile-value"><Money cents={soldCents} currency="BRL" /></strong></div>
        <div className="ax-tile"><span className="ax-tile-label">Placas</span><strong className="ax-tile-value">{won} de {revenueAwards.length}</strong></div>
        <div className="ax-tile"><span className="ax-tile-label">Previsão</span><strong className="ax-tile-value">{!missing ? "Completa" : months === null ? "—" : months > 60 ? "Mais de 5 anos" : months === 1 ? "1 mês" : months + " meses"}</strong></div>
      </div>
      <div className="ax-award-actions">
        <button type="button" className={"ax-button" + (canRequest ? " is-quiet" : "")} onClick={() => setScene({ id: award.id, preview: !mine })}>{mine ? "Rever a conquista" : "Ver como vai ser"}</button>
        {canRequest && <button type="button" className="ax-button" onClick={() => onRequest(award.id)}>{order ? "Corrigir endereço" : "Pedir a placa"}</button>}
      </div>
      <p className="ax-hint is-center">Meta desta placa: R$ {shortNumber(award.target)} em vendas aprovadas.</p>
      {scene && <AwardScene awardId={scene.id} preview={scene.preview} action={!scene.preview && canRequest ? { label: "Pedir a placa", run: () => onRequest(scene.id) } : undefined} onClose={() => setScene(null)} />}
    </div>
  );
}
