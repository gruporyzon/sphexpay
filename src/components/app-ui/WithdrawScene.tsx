// Cena do saque: a nota sai do bolso, vira um ponto de luz, viaja até o banco e o banco confirma.
import { useEffect, useRef } from "react";
import { Check, Landmark } from "lucide-react";
import { calmMotion } from "./appUi";
import { LiquidLight } from "./parts";

const springy = "cubic-bezier(.22,1.25,.36,1)", travel = "cubic-bezier(.6,0,.2,1)";
export function WithdrawScene({ text, arrived = true, onDone }: { text: string; arrived?: boolean; onDone?: () => void }) {
  const root = useRef<HTMLDivElement>(null), done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const host = root.current;
    if (!host) return;
    let alive = true;
    const find = <E extends Element>(selector: string) => host.querySelector(selector) as unknown as E, note = find<HTMLElement>(".note"), point = find<HTMLElement>(".point"), light = find<SVGPathElement>(".trail"), path = find<SVGPathElement>(".path"), bank = find<HTMLElement>(".bank");
    const running: Animation[] = [], play = (node: Element, frames: Keyframe[], options: KeyframeAnimationOptions) => { const animation = node.animate(frames, { fill: "both", ...options }); running.push(animation); return animation.finished.catch(() => undefined); };
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    const finish = () => { if (arrived) bank.classList.add("is-ok"); else bank.classList.add("is-near"); };
    bank.classList.remove("is-ok", "is-near");
    void (async () => {
      if (calmMotion() || typeof note.animate !== "function") { note.style.visibility = "hidden"; finish(); done.current?.(); return; }
      await play(note, [{ transform: "translateY(46px) scale(.9)" }, { transform: "translateY(-44px) rotate(-3deg) scale(1)" }], { duration: 620, easing: springy });
      await wait(260);
      if (!alive) return;
      void play(note, [{ transform: "translateY(-44px) rotate(-3deg) scale(1)", borderRadius: "20px", opacity: 1 }, { transform: "translateY(-14px) scale(.09)", borderRadius: "90px", opacity: 1, offset: 0.9 }, { transform: "translateY(-14px) scale(.05)", opacity: 0 }], { duration: 420, easing: travel });
      await wait(330);
      if (!alive) return;
      const length = path.getTotalLength(), frames = Array.from({ length: 25 }, (_, i) => { const at = path.getPointAtLength((length * i) / 24); return { left: at.x / 3.2 + "%", top: at.y / 2.1 + "%", opacity: 1, transform: `translate(-50%,-50%) scale(${1 + 0.5 * Math.sin((i / 24) * Math.PI)})` }; });
      void play(light, [{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], { duration: 820, easing: travel });
      await play(point, frames, { duration: 820, easing: travel });
      if (!alive) return;
      void play(point, [{ opacity: 1 }, { opacity: 0, transform: "translate(-50%,-50%) scale(4)" }], { duration: 260 });
      finish();
      await wait(620);
      if (alive) done.current?.();
    })();
    return () => { alive = false; running.forEach((animation) => animation.cancel()); };
  }, [text, arrived]);
  return (
    <div className="ax-withdraw" ref={root} aria-hidden="true">
      <svg viewBox="0 0 320 210"><path className="path" d="M74 120C96 14 224 14 246 120" /><path className="trail" pathLength={100} d="M74 120C96 14 224 14 246 120" /></svg>
      <div className="note"><LiquidLight /><b>{text}</b></div>
      <div className="pocket"><i /></div>
      <div className="bank"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" pathLength={100} /></svg><Landmark className="a" /><Check className="b" /></div>
      <i className="point" />
    </div>
  );
}
