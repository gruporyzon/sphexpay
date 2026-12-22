import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { LiquidLight, Money } from "./parts";

const hiddenKey = "spx-wallet-hidden";
export function useHiddenBalance() {
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem(hiddenKey) === "1"; } catch { return false; } });
  const toggle = () => setHidden((value) => { try { localStorage.setItem(hiddenKey, value ? "0" : "1"); } catch { /* sem armazenamento */ } return !value; });
  return [hidden, toggle] as const;
}
export function BrandMark({ size = 26 }: { size?: number }) { return <span className="ax-mark" style={{ width: size, height: size }} aria-hidden="true" />; }

export function Wallet({ cents, currency, note, onOpen }: { cents: number | null; currency: string; note: string; onOpen: () => void }) {
  const [hidden, toggle] = useHiddenBalance();
  return (
    <section className="ax-wallet" aria-label="Carteira">
      <header><span><b>Carteira</b><small>{note}</small></span><button type="button" aria-label={hidden ? "Mostrar o saldo" : "Esconder o saldo"} aria-pressed={hidden} onClick={toggle}>{hidden ? <EyeOff size={18} /> : <Eye size={18} />}</button></header>
      <button type="button" className="ax-wallet-card" onClick={onOpen} aria-label="Abrir o Financeiro">
        <LiquidLight /><BrandMark size={30} />
        <span className="ax-wallet-value"><small>Saldo total</small>{hidden ? <strong className="ax-hidden" aria-label="Saldo escondido">••••••</strong> : cents === null ? <strong>—</strong> : <strong><Money cents={cents} currency={currency} /></strong>}</span>
      </button>
    </section>
  );
}
