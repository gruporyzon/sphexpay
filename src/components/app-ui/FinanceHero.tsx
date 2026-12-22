// Topo do Financeiro: saldo, cartões no porta-cartões de vidro e os números do período.
import { useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarClock, Eye, EyeOff, Landmark } from "lucide-react";
import { useActiveSeller } from "../../hooks/useActiveSeller";
import { useAuth } from "../../hooks/useAuth";
import { Money, Tile } from "./parts";
import { CardHolder, useAppCards } from "./CardHolder";
import { StageWithdraw } from "./StageWithdraw";
import { useHiddenBalance } from "./Wallet";
import { CardManager } from "./CardManager";
import { WeekAgenda } from "./WeekAgenda";
import type { StripePayout } from "../../services/stripeConnectService";
import { useStage } from "./presentationStore";

type Props = { availableCents: number | null; pendingCents: number | null; soldCents: number | null; netCents: number | null; feesCents: number | null; count: number; loading: boolean; payouts: StripePayout[] };
export function FinanceHero({ availableCents, pendingCents, soldCents, netCents, feesCents, count, loading, payouts }: Props) {
  const { member } = useActiveSeller(), userId = useAuth().user?.id, wallet = useAppCards(member ? null : userId), pictures = wallet.cards, staged = useStage((state) => state.staged);
  const [hidden, toggle] = useHiddenBalance(), [withdrawing, setWithdrawing] = useState(false), [managing, setManaging] = useState(false), value = (cents: number | null) => (hidden ? "••••••" : cents === null ? (loading ? "…" : "—") : <Money cents={cents} />);
  return (
    <div className="ax-finance">
      <section className="ax-finance-cards" aria-label="Cartões e saldo">
        <header><span><small>Disponível</small><strong style={{ "--n": Math.max(10, 6 + Math.ceil(String(Math.abs(availableCents ?? 0)).length * 1.2)) } as CSSProperties}>{value(availableCents)}</strong></span>{!member && <button type="button" className="ax-dark-button" onClick={() => setManaging(true)}>{pictures.length ? "Meus cartões" : "Adicionar cartão"}</button>}<button type="button" className="ax-round" aria-label={hidden ? "Mostrar os valores" : "Esconder os valores"} aria-pressed={hidden} onClick={toggle}>{hidden ? <EyeOff size={18} /> : <Eye size={18} />}</button></header>
        <CardHolder hidden={hidden} pictures={pictures} onFront={wallet.front} cards={[{ key: "available", label: "Disponível", note: "Pronto para o próximo repasse", cents: availableCents }, { key: "pending", label: "A receber", note: "Vendas ainda em liberação", cents: pendingCents }, { key: "sold", label: "No período", note: "Total vendido no período", cents: soldCents }]} />
      </section>
      <div className="ax-finance-side">
        <div className="ax-tiles">
          <Tile label="A receber" foot="Vendas em liberação">{value(pendingCents)}</Tile>
          <Tile label="Vendas líquidas" foot={`${count} ${count === 1 ? "venda aprovada" : "vendas aprovadas"}`}>{value(netCents)}</Tile>
          <Tile label="Total vendido" foot="No período escolhido">{value(soldCents)}</Tile>
          <Tile label="Taxas" foot="Descontadas das vendas">{value(feesCents)}</Tile>
        </div>
        <div className="ax-finance-actions">
          <Link className="ax-button is-quiet" to="/app/financeiro/saques"><CalendarClock size={17} />Agenda e repasses</Link>
          {staged ? <button type="button" className="ax-button" disabled={!availableCents} onClick={() => setWithdrawing(true)}><Landmark size={17} />Sacar</button> : <Link className="ax-button" to="/app/financeiro/cobrancas">Criar cobrança<ArrowRight size={16} /></Link>}
        </div>
      </div>
      <WeekAgenda payouts={payouts} hidden={hidden} />
      {managing && <CardManager wallet={wallet} onClose={() => setManaging(false)} />}
      {withdrawing && <StageWithdraw onClose={() => setWithdrawing(false)} />}
    </div>
  );
}
