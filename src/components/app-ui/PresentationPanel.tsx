// Ajustes da apresentação, iguais aos do app: valor inicial, ritmo, preço, próxima placa e avisos.
import { useEffect, useState, type CSSProperties } from "react";
import { Bell, Clock3, Pause, Play, Smartphone, RotateCcw, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { LiquidLight, Money, Count, Segments, Switch, moneyText } from "./parts";
import { useStage } from "./presentationStore";
import { clock, useCountdown } from "./PresentationDock";
import { MAX_START, STARTS, STEPS, TARGETS, stepLabel, totalCents, type AlertKind, type AlertPlace, type AlertUnit } from "./presentationEngine";
import { tapFeedback } from "../../lib/tapFeedback";

const kinds: [AlertKind, string][] = [["sale", "Venda aprovada"], ["pix", "Pix gerado"], ["goal", "Meta do dia"], ["payout", "Saque enviado"], ["declined", "Cartão recusado"], ["refund", "Estorno"], ["day", "Mensagem do dia"]];
const places: { value: AlertPlace; label: string }[] = [{ value: "toast", label: "Notificação" }, { value: "island", label: "Ilha" }, { value: "both", label: "As duas" }];
const units: { value: AlertUnit; label: string }[] = [{ value: "second", label: "Por segundo" }, { value: "minute", label: "Por minuto" }, { value: "hour", label: "Por hora" }];
const unitName: Record<AlertUnit, string> = { second: "segundo", minute: "minuto", hour: "hora" };

function Range({ id, label, text, min, max, value, onChange }: { id: string; label: string; text: string; min: number; max: number; value: number; onChange: (value: number) => void }) {
  return (
    <label className="ax-range" htmlFor={id}>
      <span><b>{label}</b><em>{text}</em></span>
      <input id={id} type="range" min={min} max={max} value={value} aria-valuetext={text} style={{ "--p": ((value - min) / (max - min)) * 100 + "%" } as CSSProperties} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}

export function PresentationPanel() {
  const stage = useStage(), { config, configure, mode, staged } = stage, left = useCountdown(), navigate = useNavigate();
  const [tab, setTab] = useState<"panel" | "alerts">(mode === "alerts" ? "alerts" : "panel"), on = mode === tab;
  const [text, setText] = useState(config.startCents ? moneyText(config.startCents) : "");
  useEffect(() => { setText(config.startCents ? moneyText(config.startCents) : ""); }, [config.startCents]);
  const type = (value: string) => { const cents = Math.min(MAX_START, Number(value.replace(/\D/g, "").slice(0, 14)) || 0); configure({ startCents: cents }); setText(cents ? moneyText(cents) : ""); };
  const toggle = () => { tapFeedback(); if (on) stage.pause(); else stage.start(tab); };
  const step = STEPS[config.step];
  return (
    <section className="ax-stage" aria-label="Apresentação">
      <Segments label="O que apresentar" value={tab} onChange={setTab} options={[{ value: "panel", label: "Painel" }, { value: "alerts", label: "Notificações" }] as const} />
      <div className="ax-stage-grid">
        <div className="ax-stage-side">
          <div className="ax-hero">
            <LiquidLight />
            <header><b>{on ? (tab === "panel" ? "Vendas ao vivo" : "Avisos ligados") : tab === "panel" ? "O painel inteiro ao vivo" : "Só notificações"}</b>{on && <span>Ao vivo</span>}</header>
            {tab === "panel"
              ? <dl><div><dt>Vendido</dt><dd><Money cents={totalCents(stage.rows)} /></dd></div><div><dt>Vendas</dt><dd><Count value={stage.rows.length} /></dd></div></dl>
              : <dl><div><dt>Avisos enviados</dt><dd><Count value={stage.alerts} /></dd></div></dl>}
            <button type="button" className="ax-hero-button" onClick={toggle}>{on ? <Pause size={17} /> : <Play size={17} />}{on ? "Pausar" : tab === "panel" && staged ? "Continuar" : "Começar"}</button>
          </div>
          {tab === "panel" && on && (
            <div className="ax-next" style={{ "--f": Math.max(0, Math.min(1, 1 - left / step)) } as CSSProperties}>
              <b>{clock(left)}</b><span>para a próxima venda</span>
              <button type="button" className="ax-button is-small" onClick={() => { tapFeedback(); stage.dropNow(); }}>Cair agora</button><i aria-hidden="true" />
            </div>
          )}
          {tab === "panel" && staged && <button type="button" className="ax-button is-quiet" onClick={() => navigate("/app")}>Ver o painel <ArrowRight size={16} /></button>}
          {staged && !mode && <button type="button" className="ax-button is-quiet" onClick={() => { tapFeedback(); stage.leave(); }}><RotateCcw size={15} /> Voltar aos meus números</button>}
          {tab === "alerts" && <button type="button" className="ax-button is-quiet" onClick={() => { tapFeedback(); stage.alertNow(); }}><Bell size={16} /> Mandar um agora</button>}
        </div>
        <div className="ax-stage-main">
          {tab === "panel" ? <>
            <div className="ax-start">
              <label htmlFor="ax-start"><b>Começar com</b><input id="ax-start" type="text" inputMode="numeric" autoComplete="off" placeholder="R$ 0,00" value={text} onChange={(event) => type(event.target.value)} /></label>
              <div role="group" aria-label="Valores prontos">{STARTS.map((item) => <button type="button" key={item.cents} aria-pressed={config.startCents === item.cents} onClick={() => { tapFeedback(); configure({ startCents: item.cents }); }}>{item.label}</button>)}</div>
              {staged && <button type="button" className="ax-button is-quiet" onClick={() => { tapFeedback(); stage.restart(); }}>Recomeçar com esse valor</button>}
            </div>
            <Range id="ax-step" label="Uma venda a cada" text={stepLabel(config.step)} min={0} max={STEPS.length - 1} value={config.step} onChange={(value) => configure({ step: value })} />
            <Range id="ax-ticket" label="Valor das vendas" text={config.ticket + "% do preço"} min={30} max={300} value={config.ticket} onChange={(value) => configure({ ticket: value })} />
            <Range id="ax-target" label="Próxima placa em" text={config.target ? TARGETS[config.target] + " vendas" : "Desligado"} min={0} max={TARGETS.length - 1} value={config.target} onChange={(value) => configure({ target: value })} />
            <div className="ax-list">
              <div><Clock3 size={19} /><span><b>Tempo exato</b><small>Desligado, varia um pouco</small></span><Switch label="Tempo exato" checked={config.exact} onChange={(value) => configure({ exact: value })} /></div>
              <div><Bell size={19} /><span><b>Avisar cada venda</b></span><Switch label="Avisar cada venda" checked={config.notify} onChange={(value) => configure({ notify: value })} /></div>
              <div><Smartphone size={19} /><span><b>Abrir a ilha no topo</b></span><Switch label="Abrir a ilha no topo" checked={config.island} onChange={(value) => configure({ island: value })} /></div>
            </div>
            <p className="ax-hint">Todos os módulos começam no valor escolhido e sobem juntos. Com a próxima placa ligada, o valor das vendas se ajusta para chegar nela. Com ilha e avisos ligados, eles se revezam. Nada é gravado: suas vendas reais ficam guardadas e voltam quando você sair.</p>
          </> : <>
            <Range id="ax-amount" label="Quantidade" text={`${config.amount} ${config.amount === 1 ? "aviso" : "avisos"} por ${unitName[config.unit]}`} min={1} max={config.unit === "second" ? 3 : 30} value={Math.min(config.amount, config.unit === "second" ? 3 : 30)} onChange={(value) => configure({ amount: value })} />
            <Segments label="Ritmo dos avisos" value={config.unit} options={units} onChange={(unit) => configure({ unit, amount: unit === "second" ? Math.min(3, config.amount) : config.amount })} />
            <h3>Onde aparece</h3>
            <Segments label="Onde aparece" value={config.place} options={places} onChange={(place) => configure({ place })} />
            <h3>O que avisar</h3>
            <div className="ax-chips">{kinds.map(([kind, label]) => <button type="button" key={kind} aria-pressed={config.kinds[kind]} onClick={() => { tapFeedback(); configure({ kinds: { ...config.kinds, [kind]: !config.kinds[kind] } }); }}>{label}</button>)}</div>
            <p className="ax-hint">Os avisos aparecem só nesta tela. Nenhuma notificação é enviada para clientes nem para outros aparelhos.</p>
          </>}
        </div>
      </div>
    </section>
  );
}
