// Saque dentro da apresentação: valor, deslize para confirmar e a cena até o banco. Não move dinheiro real.
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ChevronsRight } from "lucide-react";
import { Modal } from "../ui";
import { moneyText } from "./parts";
import { WithdrawScene } from "./WithdrawScene";
import { useStage } from "./presentationStore";
import { saldo } from "../../shared/stage/timeline";
import { tapFeedback } from "../../lib/tapFeedback";

function Slide({ label, disabled, onConfirm }: { label: string; disabled: boolean; onConfirm: () => void }) {
  const track = useRef<HTMLDivElement>(null), start = useRef<number | null>(null), [x, setX] = useState(0);
  const room = () => (track.current ? track.current.clientWidth - 88 - 12 : 1);
  const move = (event: PointerEvent) => { if (start.current !== null) setX(Math.max(0, Math.min(room(), event.clientX - start.current))); };
  const end = () => { if (start.current === null) return; start.current = null; if (x > room() * 0.82) { setX(room()); tapFeedback(); onConfirm(); } else setX(0); };
  const keys = (event: KeyboardEvent) => { if (!disabled && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); onConfirm(); } };
  return <div ref={track} className={"ax-slide" + (disabled ? " is-off" : "")}><button type="button" disabled={disabled} aria-label={label} className="ax-ring" style={{ transform: `translateX(${x}px)`, transition: start.current === null ? undefined : "none" }} onKeyDown={keys} onPointerDown={(event) => { start.current = event.clientX - x; event.currentTarget.setPointerCapture(event.pointerId); }} onPointerMove={move} onPointerUp={end} onPointerCancel={end}><ChevronsRight size={22} /></button><span>{label}</span></div>;
}
export function StageWithdraw({ onClose }: { onClose: () => void }) {
  const sales = useStage((state) => state.sales), session = useStage((state) => state.session), withdraw = useStage((state) => state.withdraw), currency = session?.moeda ?? "BRL";
  const [balance] = useState(() => saldo(sales, session?.saques ?? []).livre), [cents, setCents] = useState(balance), [phase, setPhase] = useState<"edit" | "going" | "done">("edit");
  return (
    <Modal title="Sacar" className="ax-withdraw-modal" onClose={onClose}>
      {phase === "edit" ? <>
        <p className="ax-hint">Disponível agora: <b>{moneyText(balance, currency)}</b></p>
        <input className="ax-amount" aria-label="Valor do saque" inputMode="numeric" autoComplete="off" value={moneyText(cents, currency)} onChange={(event) => setCents(Math.min(balance, Number(event.target.value.replace(/\D/g, "").slice(0, 14)) || 0))} />
        <div className="ax-chips is-center">{[25, 50, 100].map((share) => <button type="button" key={share} aria-pressed={cents === Math.round((balance * share) / 100)} onClick={() => setCents(Math.round((balance * share) / 100))}>{share === 100 ? "Tudo" : share + "%"}</button>)}</div>
        <Slide label="Deslize para sacar" disabled={cents <= 0} onConfirm={() => { if (withdraw(cents)) setPhase("going"); }} />
      </> : <div className="ax-withdraw-result">
        <WithdrawScene text={moneyText(cents, currency)} onDone={() => setPhase("done")} />
        <h3>{phase === "done" ? "Saque enviado" : "Enviando ao banco"}</h3><strong>{moneyText(cents, currency)}</strong>
        <button type="button" className="ax-button" disabled={phase !== "done"} onClick={onClose}>Pronto</button>
      </div>}
    </Modal>
  );
}
