// Ajustes da apresentação, os mesmos do app do iPhone: moeda, valor inicial, dias anteriores, ritmo, liberação e avisos.
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { ArrowRight, Bell, Clock3, Pause, Play, RotateCcw, Smartphone, TrendingUp } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { LiquidLight, Money, Count, Segments, Switch, moneyText } from "./parts";
import { useStage } from "./presentationStore";
import { clock, useCountdown } from "./PresentationDock";
import { receives, totalCents } from "./presentationEngine";
import { ALVOS, Linha, MAX, MAX_DIA, MAX_VIVAS, PASSOS, novaSessao, produtos, type Ajustes, type Moeda, type TipoAviso } from "../../shared/stage/timeline";
import { tapFeedback } from "../../lib/tapFeedback";
import { useAppLocale } from "../../i18n/localeStore";

const kinds: [TipoAviso, string][] = [["venda", "Venda aprovada"], ["pixg", "Pix gerado"], ["meta", "Meta do dia"], ["saque", "Saque enviado"], ["rec", "Cartão recusado"], ["est", "Estorno"], ["dia", "Mensagem do dia"]];
const places: { value: Ajustes["forma"]; label: string }[] = [{ value: "av", label: "Notificação" }, { value: "il", label: "Ilha" }, { value: "as", label: "As duas" }];
const units: { value: Ajustes["un"]; label: string }[] = [{ value: "seg", label: "Por segundo" }, { value: "min", label: "Por minuto" }, { value: "hora", label: "Por hora" }];
const unitName: Record<Ajustes["un"], string> = { seg: "segundo", min: "minuto", hora: "hora" };
const currencies: { value: Moeda; label: string }[] = [{ value: "BRL", label: "Real" }, { value: "EUR", label: "Euro" }, { value: "USD", label: "Dólar" }];
const releases: { value: Ajustes["libera"]; label: string }[] = [{ value: "agora", label: "Na hora" }, { value: "d2", label: "Em 2 dias" }, { value: "semana", label: "Durante a semana" }];
const reaches = [{ value: "7", label: "7 dias" }, { value: "30", label: "30 dias" }, { value: "60", label: "60 dias" }] as const;
const starts = [{ cents: 0, label: "Zero" }, { cents: 100_000, label: "1 mil" }, { cents: 1_000_000, label: "10 mil" }, { cents: 10_000_000, label: "100 mil" }];
const stepText = (step: number) => { const seconds = PASSOS[step]; return seconds < 60 ? seconds + " segundos" : seconds === 60 ? "1 minuto" : seconds / 60 + " minutos"; };

function Range({ id, label, text, min, max, value, onChange }: { id: string; label: string; text: string; min: number; max: number; value: number; onChange: (value: number) => void }) {
  return (
    <label className="ax-range" htmlFor={id}>
      <span><b>{label}</b><em>{text}</em></span>
      <input id={id} type="range" min={min} max={max} value={value} aria-valuetext={text} style={{ "--p": ((value - min) / (max - min)) * 100 + "%" } as CSSProperties} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}
function MoneyField({ id, label, cents, currency, max, onChange }: { id: string; label: string; cents: number; currency: Moeda; max: number; onChange: (cents: number) => void }) {
  return <label htmlFor={id}><b>{label}</b><input id={id} type="text" inputMode="numeric" autoComplete="off" placeholder={moneyText(0, currency)} value={cents ? moneyText(cents, currency) : ""} onChange={(event) => onChange(Math.min(max, Number(event.target.value.replace(/\D/g, "").slice(0, 14)) || 0))} /></label>;
}
/** Mostra como ficam os dias antes de começar. */
function DaysPreview({ config }: { config: Ajustes }) {
  const { ontem, de, ate, cresce, moeda } = config, days = useMemo(() => {
    if (!ontem || !(de || ate)) return [];
    const session = novaSessao({ ...config, ini: 0, dias: 7 }, null, { semente: "amostra" }), sums = Array(7).fill(0) as number[];
    for (const sale of new Linha(session).rows) sums[6 - Math.min(6, Math.floor((session.zero - 1 - sale.t) / 86_400_000))] += sale.c;
    return sums;
  }, [ontem, de, ate, cresce, moeda]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!days.length) return null;
  const top = Math.max(...days), low = Math.min(...days), scale = (cents: number) => (top > low ? 42 + ((cents - low) / (top - low)) * 58 : 100);
  return <div className="ax-days" aria-label="Exemplo dos últimos 7 dias">{days.map((cents, i) => <span key={i} style={{ "--h": scale(cents) + "%", "--i": i } as CSSProperties}><i /><small>{moneyText(cents, moeda)}</small></span>)}</div>;
}

export function PresentationPanel() {
  useAppLocale((state) => state.locale);
  const stage = useStage(), { config, configure, mode, staged, session } = stage, left = useCountdown(), navigate = useNavigate();
  const [tab, setTab] = useState<"panel" | "alerts">(mode === "alerts" ? "alerts" : "panel"), on = mode === tab;
  useEffect(() => { if (mode) setTab(mode); }, [mode]);
  const toggle = () => { tapFeedback(); if (on) stage.pause(); else stage.start(tab); };
  const goods = useMemo(() => produtos(stage.products, config.moeda, { BRL: 1, EUR: 6.07, USD: 5.68, ...stage.rates }), [stage.products, stage.rates, config.moeda]);
  // Moeda, valor inicial, dias anteriores e liberação só mudam ao recomeçar.
  const pending = Boolean(session && (session.moeda !== config.moeda || session.ini !== config.ini || session.libera !== config.libera || Boolean(session.hist) !== (config.ontem && Boolean(config.de || config.ate)) || (session.hist && (session.hist.dias !== config.dias || session.hist.cresce !== config.cresce || session.hist.de !== Math.min(config.de || config.ate, config.ate || config.de) || session.hist.ate !== Math.max(config.de, config.ate)))));
  return (
    <section className="ax-stage" aria-label="Apresentação">
      <Segments label="O que apresentar" value={tab} onChange={setTab} options={[{ value: "panel", label: "Painel" }, { value: "alerts", label: "Notificações" }] as const} />
      <div className="ax-stage-grid">
        <div className="ax-stage-side">
          <div className="ax-hero">
            <LiquidLight />
            <header><b>{on ? (tab === "panel" ? "Vendas ao vivo" : "Avisos ligados") : tab === "panel" ? "O painel inteiro ao vivo" : "Só notificações"}</b>{on && <span>Ao vivo</span>}</header>
            {tab === "panel"
              ? <dl><div><dt>Vendido</dt><dd><Money cents={totalCents(stage.rows)} /></dd></div><div><dt>Vendas</dt><dd><Count value={stage.rows.filter(row => row.status === "approved").length} /></dd></div></dl>
              : <dl><div><dt>Avisos enviados</dt><dd><Count value={stage.alerts} /></dd></div></dl>}
            <button type="button" className="ax-hero-button" onClick={toggle}>{on ? <Pause size={17} /> : <Play size={17} />}{on ? "Pausar" : tab === "panel" && staged ? "Continuar" : "Começar"}</button>
          </div>
          {tab === "panel" && on && (
            <div className="ax-next" style={{ "--f": Math.max(0, Math.min(1, 1 - left / PASSOS[config.passo])) } as CSSProperties}>
              <b>{clock(left)}</b><span>para a próxima venda</span>
              <button type="button" className="ax-button is-small" onClick={() => { tapFeedback(); stage.dropNow(); }}>Cair agora</button><i aria-hidden="true" />
            </div>
          )}
          {tab === "panel" && staged && stage.liveSales >= MAX_VIVAS && <p className="ax-hint">Esta apresentação chegou ao limite de vendas. Recomece para continuar.</p>}
          {tab === "panel" && pending && <button type="button" className="ax-button" onClick={() => { tapFeedback(); stage.restart(); }}>Aplicar e recomeçar</button>}
          {tab === "panel" && staged && <button type="button" className="ax-button is-quiet" onClick={() => navigate("/app")}>Ver o painel <ArrowRight size={16} /></button>}
          {staged && <button type="button" className="ax-button is-quiet" onClick={() => { tapFeedback(); stage.leave(); }}><RotateCcw size={15} /> Voltar aos meus números</button>}
          {tab === "alerts" && <button type="button" className="ax-button is-quiet" onClick={() => { tapFeedback(); stage.alertNow(); }}><Bell size={16} /> Mandar um agora</button>}
          <p className="ax-hint">O que você muda aqui muda no app do iPhone também, e as vendas caem juntas nos dois.</p>
        </div>
        <div className="ax-stage-main">
          {tab === "panel" ? <>
            <section className="ax-block">
              <h3>Receber em</h3>
              <Segments label="Receber em" value={config.moeda} options={currencies} onChange={(moeda) => configure({ moeda })} />
              <p className="ax-hint">{receives[config.moeda]}</p>
              <div className="ax-goods" aria-label="Produtos que vendem na apresentação">{goods.slice(0, 6).map((item) => <span key={item.id}><b translate="no">{item.n}</b>{moneyText(item.c, config.moeda)}</span>)}</div>
              <p className="ax-hint">{stage.products.length ? "São os produtos cadastrados na sua conta." : "Exemplos. Cadastre um produto e ele entra no lugar."}</p>
            </section>
            <section className="ax-block ax-start">
              <MoneyField id="ax-start" label={config.ontem ? "Hoje começa com" : "Começar com"} cents={config.ini} currency={config.moeda} max={MAX} onChange={(ini) => configure({ ini })} />
              <div role="group" aria-label="Valores prontos">{starts.map((item) => <button type="button" key={item.cents} aria-pressed={config.ini === item.cents} onClick={() => { tapFeedback(); configure({ ini: item.cents }); }}>{item.label}</button>)}</div>
              {staged && !pending && <button type="button" className="ax-button is-quiet" onClick={() => { tapFeedback(); stage.restart(); }}>Recomeçar com esse valor</button>}
            </section>
            <section className="ax-block">
              <div className="ax-switch-row"><span><h3>Dias anteriores</h3><small>Ontem, semana passada e mês passado nos gráficos</small></span><Switch label="Dias anteriores" checked={config.ontem} onChange={(ontem) => configure({ ontem })} /></div>
              {config.ontem && <>
                <div className="ax-pair ax-start"><MoneyField id="ax-from" label="Cada dia, de" cents={config.de} currency={config.moeda} max={MAX_DIA} onChange={(de) => configure({ de })} /><MoneyField id="ax-to" label="até" cents={config.ate} currency={config.moeda} max={MAX_DIA} onChange={(ate) => configure({ ate })} /></div>
                <DaysPreview config={config} />
                <Segments label="Até quando voltar" value={String(config.dias) as "7" | "30" | "60"} options={reaches} onChange={(dias) => configure({ dias: Number(dias) })} />
                <div className="ax-switch-row"><TrendingUp size={19} /><span><b>Crescer até hoje</b><small>Os dias mais novos vendem mais</small></span><Switch label="Crescer até hoje" checked={config.cresce} onChange={(cresce) => configure({ cresce })} /></div>
                <p className="ax-hint">Cada dia recebe um valor próprio, perto do que você escolheu. Nenhum se repete.</p>
              </>}
            </section>
            <Range id="ax-step" label="Uma venda a cada" text={stepText(config.passo)} min={0} max={PASSOS.length - 1} value={config.passo} onChange={(passo) => configure({ passo })} />
            <Range id="ax-ticket" label="Valor das vendas" text={config.ticket + "% do preço"} min={30} max={300} value={config.ticket} onChange={(ticket) => configure({ ticket })} />
            <Range id="ax-approval" label="Aprovação" text={config.aprovacao + "%"} min={0} max={100} value={config.aprovacao} onChange={(aprovacao) => configure({ aprovacao })} />
            <Range id="ax-refund" label="Reembolsos" text={config.reembolso + "%"} min={0} max={100} value={config.reembolso} onChange={(reembolso) => configure({ reembolso })} />
            <p className="ax-hint">Recusas no cartão reduzem a aprovação; reembolsos reduzem o faturamento e o saldo.</p>
            <Range id="ax-target" label="Próxima placa em" text={config.alvo ? ALVOS[config.alvo] + " vendas" : "Desligado"} min={0} max={ALVOS.length - 1} value={config.alvo} onChange={(alvo) => configure({ alvo })} />
            <section className="ax-block">
              <h3>Liberar para sacar</h3>
              <Segments label="Liberar para sacar" value={config.libera} options={releases} onChange={(libera) => configure({ libera })} />
              <p className="ax-hint">{config.moeda === "BRL" ? "Pix e Apple Pay caem na hora neste painel. Cartão e boleto entram na agenda do Financeiro." : "O Apple Pay cai na hora. Cartão e transferência entram na agenda do Financeiro."}</p>
            </section>
            <div className="ax-list">
              <div><Clock3 size={19} /><span><b>Tempo exato</b><small>Desligado, varia um pouco</small></span><Switch label="Tempo exato" checked={config.exato} onChange={(exato) => configure({ exato })} /></div>
              <div><Bell size={19} /><span><b>Avisar cada venda</b></span><Switch label="Avisar cada venda" checked={config.aviso} onChange={(aviso) => configure({ aviso })} /></div>
              <div><Smartphone size={19} /><span><b>Abrir a ilha no topo</b></span><Switch label="Abrir a ilha no topo" checked={config.ilha} onChange={(ilha) => configure({ ilha })} /></div>
            </div>
            <p className="ax-hint">Suas vendas reais ficam guardadas e voltam quando você sair. A apresentação termina sozinha depois de 24 horas sem uso.</p>
          </> : <>
            <Range id="ax-amount" label="Quantidade" text={`${config.q} ${config.q === 1 ? "aviso" : "avisos"} por ${unitName[config.un]}`} min={1} max={config.un === "seg" ? 3 : 30} value={Math.min(config.q, config.un === "seg" ? 3 : 30)} onChange={(q) => configure({ q })} />
            <Segments label="Ritmo dos avisos" value={config.un} options={units} onChange={(un) => configure({ un, q: un === "seg" ? Math.min(3, config.q) : config.q })} />
            <h3>Onde aparece</h3>
            <Segments label="Onde aparece" value={config.forma} options={places} onChange={(forma) => configure({ forma })} />
            <h3>O que avisar</h3>
            <div className="ax-chips">{kinds.map(([kind, label]) => <button type="button" key={kind} aria-pressed={config.tipos[kind]} onClick={() => { tapFeedback(); configure({ tipos: { ...config.tipos, [kind]: !config.tipos[kind] } }); }}>{kind === "pixg" && config.moeda !== "BRL" ? "Pagamento iniciado" : label}</button>)}</div>
            <p className="ax-hint">Os avisos aparecem só nesta tela. Nenhuma notificação é enviada para clientes nem para outros aparelhos.</p>
          </>}
        </div>
      </div>
    </section>
  );
}
