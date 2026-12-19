import {useCallback,useEffect,useMemo,useRef,useState} from 'react'
import {ArrowLeft,Settings2} from 'lucide-react'
import {MotionConfig} from 'framer-motion'
import {Brand} from './Navigation'
import {RealLiquidDashboard} from './RealLiquidDashboard'
import {PresentationToast} from './PresentationToast'
import type {LiquidSnapshot} from './useRealLiquidData'
import {createPresentationRows,createPresentationEvent,eventFromRow,readPresentation,type PresentationEvent} from './presentationScenario'
import {demoExchangeRates} from '../../demo/demoSimulationEngine'
import {periodBounds,previousPeriodBounds,type Currency,type ExchangeRate} from '../../lib/dashboardFinance'
import type {PeriodFilter} from '../../types'

const rates:ExchangeRate[]=(['BRL','USD','EUR'] as Currency[]).flatMap(baseCurrency=>(['BRL','USD','EUR'] as Currency[]).filter(quoteCurrency=>quoteCurrency!==baseCurrency).map(quoteCurrency=>({baseCurrency,quoteCurrency,rate:demoExchangeRates[quoteCurrency]/demoExchangeRates[baseCurrency],source:'Cotações simuladas',observedAt:new Date().toISOString()})))
const unavailable={status:'loading'} as const
export default function LiquidPresentation({theme,onExit,onSettings}:{theme:'light'|'dark';onExit:()=>void;onSettings?:()=>void}){
 const [config]=useState(readPresentation),[ledger,setLedger]=useState(()=>createPresentationRows(config)),[period,setPeriod]=useState<PeriodFilter>({preset:config.period}),[event,setEvent]=useState<PresentationEvent|null>(null),[visible,setVisible]=useState(()=>!document.hidden);
 const seed=useRef(Date.now()+1000000),counter=useRef(0),closeToast=useCallback(()=>setEvent(null),[]);
 useEffect(()=>{const sync=()=>setVisible(!document.hidden);document.addEventListener('visibilitychange',sync);return()=>document.removeEventListener('visibilitychange',sync)},[]);
 useEffect(()=>{
  if(!config.live||!visible)return;
  const timer=setInterval(()=>{if(counter.current>=1000){clearInterval(timer);return}const sale=createPresentationEvent(config,counter.current++,seed.current);setLedger(rows=>[sale,...rows]);if((config.notifications&&sale.status==='approved')||(config.notifyDeclined&&sale.status==='declined'))setEvent(eventFromRow(sale));},config.interval*1000);
  return()=>clearInterval(timer);
 },[config,visible]);
 const snapshot=useMemo<LiquidSnapshot>(()=>{
  const current=periodBounds(period),previous=previousPeriodBounds(period),today=periodBounds({preset:'today'});
  const list=(start:Date,end:Date)=>ledger.filter(r=>{const t=Date.parse(r.occurredAt);return t>=start.getTime()&&t<=end.getTime()});
  return {data:{sales:{status:'ready',value:{current:list(current.start,current.end),previous:list(previous.start,previous.end),today:list(today.start,today.end),sinceVisit:[]}},rates:{status:'ready',value:rates},products:{status:'ready',value:[]},finance:unavailable,subscriptions:unavailable,tax:unavailable},refresh:()=>{}};
 },[ledger,period]);
 return <MotionConfig reducedMotion="user"><div className={'spx-liquid spx-real-app spx-presentation spx-'+theme}>
  <header className="spx-presentation-header"><Brand/><span className="spx-presentation-note">Dados simulados</span><div className="spx-presentation-header-actions">{onSettings&&<button type="button" className="spx-chip" aria-label="Configurar apresentação" onClick={onSettings}><Settings2 size={17}/></button>}<button type="button" className="spx-chip" onClick={onExit}><ArrowLeft size={16}/> Voltar ao painel</button></div></header>
  <main className="spx-presentation-main"><RealLiquidDashboard snapshot={snapshot} period={period} setPeriod={setPeriod} canFinance={false} canSubscriptions={false} canReports={false} allowedActions={[]} onAction={()=>{}} presentation/></main>
  <PresentationToast event={event} onClose={closeToast}/>
 </div></MotionConfig>
}
