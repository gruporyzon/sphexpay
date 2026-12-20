import {useCallback,useState} from 'react'
import {ArrowUpRight,Bell,Check,ChartNoAxesCombined,Play,RotateCcw,Settings2,SlidersHorizontal} from 'lucide-react'
import {useNavigate} from 'react-router-dom'
import {GlassSelect} from './GlassSelect'
import {PresentationToast} from './PresentationToast'
import {configError,defaultPresentation,eventOptions,paymentOptions,presentationMoney,presentationPeriods,presentationPresets,readPresentation,savePresentation,targetMetrics,type EventStatus,type PaymentMethod,type PresentationConfig,type PresentationEvent} from './presentationScenario'

type NumberKey='volume'|'sales'|'approval'|'fee'|'growth'|'interval'
function NumberField({label,value,onChange,suffix,min,max,step=1}:{label:string;value:number;onChange:(n:number)=>void;suffix?:string;min:number;max:number;step?:number}){
 return <label className="spx-scenario-field"><span>{label}</span><div className="spx-scenario-input"><input type="number" inputMode="decimal" min={min} max={max} step={step} value={Number.isFinite(value)?value:''} onChange={e=>onChange(e.target.value===''?NaN:Number(e.target.value))}/>{suffix&&<small>{suffix}</small>}</div></label>
}
function Switch({label,detail,value,onChange}:{label:string;detail:string;value:boolean;onChange:(v:boolean)=>void}){
 return <div className="spx-scenario-switch-row"><div><strong>{label}</strong><small>{detail}</small></div><button type="button" role="switch" aria-label={label} aria-checked={value} className="spx-scenario-switch" onClick={()=>onChange(!value)}><i/></button></div>
}
export function PresentationSettings(){
 const navigate=useNavigate(),[config,setConfig]=useState(readPresentation),[status,setStatus]=useState<EventStatus>('approved'),[method,setMethod]=useState<PaymentMethod>('Pix'),[testPrice,setTestPrice]=useState(197),[product,setProduct]=useState('Produto de exemplo'),[toast,setToast]=useState<PresentationEvent|null>(null),[message,setMessage]=useState('');
 const closeToast=useCallback(()=>setToast(null),[]),error=configError(config),metrics=error?null:targetMetrics(config);
 const update=<K extends keyof PresentationConfig,>(key:K,value:PresentationConfig[K])=>{setConfig(c=>({...c,[key]:value}));setMessage('')};
 const number=(key:NumberKey)=>(value:number)=>update(key,value);
 const save=(open=false)=>{if(error)return;const ok=savePresentation(config);if(!ok){setMessage('Não foi possível salvar neste navegador. Verifique o armazenamento local.');return}setMessage('Configurações salvas.');if(open)navigate('/app/apresentacao')};
 const testValid=Number.isFinite(testPrice)&&testPrice>=.01&&testPrice<=100000000&&product.trim().length>0;
 return <section className="spx-scenario-settings">
  <header className="spx-scenario-heading"><div className="spx-scenario-heading-icon"><ChartNoAxesCombined size={23} strokeWidth={1.6}/></div><div><h2>Apresentação</h2><p>Configure sua apresentação de vendas sem alterar sua operação real.</p></div></header>
  <div className="spx-scenario-actions"><button type="button" className="spx-scenario-primary" disabled={!!error} onClick={()=>save(true)}>Abrir painel <ArrowUpRight size={17}/></button><button type="button" className="spx-scenario-secondary" disabled={!!error} onClick={()=>save()}><Check size={16}/> Salvar</button></div>
  <div className="spx-scenario-summary"><div><small>Volume inicial</small><strong>{metrics?presentationMoney(metrics.gross):'—'}</strong></div><div><small>Receita líquida</small><strong>{metrics?presentationMoney(metrics.net):'—'}</strong></div><div><small>Ticket médio</small><strong>{metrics?presentationMoney(metrics.ticket):'—'}</strong></div><div><small>Aprovação estimada</small><strong>{metrics?metrics.approval.toLocaleString('pt-BR',{maximumFractionDigits:1})+'%':'—'}</strong></div></div>
  <section className="spx-scenario-section"><div className="spx-scenario-section-title"><SlidersHorizontal size={18}/><h3>Resultado inicial</h3></div><div className="spx-scenario-presets">{presentationPresets.map(p=><button type="button" key={p.label} className="spx-scenario-secondary" onClick={()=>{setConfig({...p.config});setMessage('')}}>{p.label}</button>)}</div>
   <div className="spx-scenario-form">
    <NumberField label="Volume processado" value={config.volume} onChange={number('volume')} suffix="R$" min={1} max={100000000} step={.01}/>
    <NumberField label="Vendas aprovadas" value={config.sales} onChange={number('sales')} min={1} max={10000}/>
    <NumberField label="Taxa de aprovação" value={config.approval} onChange={number('approval')} suffix="%" min={50} max={100} step={.1}/>
    <NumberField label="Taxas da operação" value={config.fee} onChange={number('fee')} suffix="%" min={0} max={50} step={.1}/>
    <NumberField label="Variação vs. anterior" value={config.growth} onChange={number('growth')} suffix="%" min={-80} max={500} step={.1}/>
    <div className="spx-scenario-field"><span>Período inicial</span><GlassSelect label="Período inicial" className="spx-chip spx-scenario-select" options={presentationPeriods} value={config.period} onChange={v=>update('period',v)}/></div>
   </div><p className="spx-scenario-hint">Ticket, receita líquida, histórico e gráficos são calculados a partir dos valores acima. A aprovação varia conforme o número inteiro de transações.</p>
  </section>
  <section className="spx-scenario-section"><div className="spx-scenario-section-title"><Play size={18}/><h3>Vendas em tempo real</h3></div><Switch label="Simular novas vendas" detail="Atualiza os resultados enquanto a apresentação estiver aberta (até 1.000 novas vendas por sessão)." value={config.live} onChange={v=>update('live',v)}/><div className="spx-scenario-form"><NumberField label="Intervalo entre vendas" value={config.interval} onChange={number('interval')} suffix="s" min={3} max={120}/></div></section>
  <section className="spx-scenario-section"><div className="spx-scenario-section-title"><Bell size={18}/><h3>Notificações</h3></div><Switch label="Alertas de venda aprovada" detail="Exibe alertas dentro da apresentação; não envia notificações reais." value={config.notifications} onChange={v=>update('notifications',v)}/><Switch label="Incluir vendas recusadas" detail="Exibe também os pagamentos que não foram aprovados." value={config.notifyDeclined} onChange={v=>update('notifyDeclined',v)}/>
   <div className="spx-scenario-section-title spx-scenario-test-title"><Settings2 size={17}/><h4>Testar uma notificação</h4></div>
   <div className="spx-scenario-form"><div className="spx-scenario-field"><span>Tipo de alerta</span><GlassSelect className="spx-chip spx-scenario-select" label="Tipo de alerta" options={eventOptions} value={status} onChange={setStatus}/></div><div className="spx-scenario-field"><span>Método de pagamento</span><GlassSelect className="spx-chip spx-scenario-select" label="Método de pagamento" options={paymentOptions} value={method} onChange={setMethod}/></div><NumberField label="Valor da venda" value={testPrice} onChange={setTestPrice} suffix="R$" min={.01} max={100000000} step={.01}/><label className="spx-scenario-field"><span>Produto</span><div className="spx-scenario-input"><input value={product} onChange={e=>setProduct(e.target.value)} maxLength={60}/></div></label></div>
   <button type="button" className="spx-scenario-secondary spx-scenario-test-button" disabled={!testValid} onClick={()=>setToast({id:String(Date.now()),status,method,cents:Math.round(testPrice*100),product:product.trim()})}><Bell size={16}/> Gerar prévia</button><p className="spx-scenario-hint">A prévia aparece apenas neste dispositivo e não envia push, não registra vendas nem movimenta saldo.</p>
  </section>
  <footer className="spx-scenario-footer"><button type="button" className="spx-scenario-secondary" onClick={()=>{setConfig({...defaultPresentation});setMessage('')}}><RotateCcw size={16}/> Restaurar padrão</button><div role="status" className={error?'spx-scenario-error':'spx-scenario-message'}>{error||message}</div></footer>
  <PresentationToast event={toast} onClose={closeToast} preview/>
 </section>
}
