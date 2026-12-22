// Agenda da semana: quanto entrou e quanto fica livre para sacar em cada um dos próximos dias.
import { CalendarCheck2 } from "lucide-react";
import { useMemo, type CSSProperties } from "react";
import type { StripePayout } from "../../services/stripeConnectService";
import { agenda } from "../../shared/stage/timeline";
import { uiLocale, useAppLocale } from "../../i18n/localeStore";
import { panelCurrency } from "../../lib/panelCurrency";
import { Money, moneyText } from "./parts";
import { useStage } from "./presentationStore";

const DAY = 86_400_000;
type Week = { days: { t: number; c: number }[]; received: number | null; week: number; later: number };
function useWeek(payouts: StripePayout[]): Week {
  const staged = useStage((state) => state.staged), sales = useStage((state) => state.sales);
  return useMemo(() => {
    if (staged) { const plan = agenda(sales); return { days: plan.dias, received: plan.entrou, week: plan.semana, later: plan.depois }; }
    // Conta real: os repasses que a Stripe já programou.
    const start = new Date().setHours(0, 0, 0, 0), days = Array.from({ length: 7 }, (_, i) => ({ t: start + i * DAY, c: 0 }));
    let later = 0;
    for (const item of payouts) {
      if (item.currency !== panelCurrency() || !item.arrivalDate || (item.status !== "pending" && item.status !== "in_transit")) continue;
      const index = Math.floor((new Date(item.arrivalDate).setHours(0, 0, 0, 0) - start) / DAY + 0.5);
      if (index > 6) later += item.amountCents; else if (index >= 0) days[index].c += item.amountCents;
    }
    return { days, received: null, week: days.reduce((sum, day) => sum + day.c, 0), later };
  }, [staged, sales, payouts]);
}
export function WeekAgenda({ payouts, hidden = false }: { payouts: StripePayout[]; hidden?: boolean }) {
  useAppLocale((state) => state.locale);
  const { days, received, week, later } = useWeek(payouts), top = Math.max(1, ...days.map((day) => day.c)), locale = uiLocale(), mask = "••••••";
  const name = (t: number, i: number) => (i === 0 ? "Hoje" : i === 1 ? "Amanhã" : new Date(t).toLocaleDateString(locale, { weekday: "short" }).replace(".", ""));
  return (
    <section className="ax-dark ax-agenda" aria-label="Agenda da semana">
      <header className="ax-panel-head"><h2>Agenda da semana</h2>{later > 0 && <small><span>Depois disso</span> {hidden ? mask : moneyText(later)}</small>}</header>
      <dl>
        {received !== null && <div><dt>Recebido em 7 dias</dt><dd>{hidden ? mask : <Money cents={received} />}</dd></div>}
        <div><dt>Libera para sacar nesta semana</dt><dd>{hidden ? mask : <Money cents={week} />}</dd></div>
      </dl>
      <ol>{days.map((day, i) => (
        <li key={day.t} className={(i === 0 ? "is-today" : "") + (day.c ? " has-value" : "")} style={{ "--h": Math.max(day.c ? 9 : 3, (day.c / top) * 100) + "%", "--i": i } as CSSProperties}>
          <b>{hidden ? "••" : day.c ? moneyText(day.c) : "—"}</b><i aria-hidden="true"><u /></i><span>{name(day.t, i)}</span><small>{new Date(day.t).toLocaleDateString(locale, { day: "2-digit", month: "2-digit" })}</small>
        </li>))}</ol>
      {!week && !later && <p className="ax-hint"><CalendarCheck2 size={16} /> <span>Quando uma venda ficar para liberar, o dia aparece aqui.</span></p>}
    </section>
  );
}
