import {useEffect,useMemo,useState} from "react";
import {ArrowLeft,Pause,Play,RotateCcw} from "lucide-react";
import {MotionConfig} from "framer-motion";
import {Brand} from "./Navigation";
import {GlassSelect} from "./GlassSelect";
import {RealLiquidDashboard} from "./RealLiquidDashboard";
import type {LiquidSnapshot} from "./useRealLiquidData";
import {calculateDynamicInterval,createHistory,defaultDemoConfig,demoExchangeRates,demoPresets,fallbackDemoProducts,generateNextEvent,reconcileDemoLedger,seedFromSession} from "../../demo/demoSimulationEngine";
import type {DemoSession,DemoTransaction} from "../../demo/types";
import {periodBounds,previousPeriodBounds,type Currency,type ExchangeRate} from "../../lib/dashboardFinance";
import type {PeriodFilter} from "../../types";

const presets=[{value:"normal",label:"Operação normal"},{value:"high",label:"Alto volume"},{value:"launch",label:"Lançamento"}] as const;
type Preset=typeof presets[number]["value"];
const productIds=new Map(fallbackDemoProducts.map(p=>[p.name,p.id]));
function withProduct(row:DemoTransaction):DemoTransaction{return {...row,productId:productIds.get(row.productName)??null}}
function createSession(preset:Preset):DemoSession{
 const now=new Date(),id=crypto.randomUUID?.()??String(now.getTime()),seed=seedFromSession(id);
 // This session never uses a seller ID or real catalog. No persistence or push queue.
 const base=defaultDemoConfig(),selected=demoPresets[preset],config={...base,...selected,initialSales:Math.min(260,selected.initialSales),memoryLimit:2000,pushNotifications:{...base.pushNotifications,enabled:false}};
 const session:DemoSession={version:2,active:true,paused:false,sessionId:id,seed,ownerId:"presentation-only",startedAt:now.toISOString(),expiresAt:new Date(now.getTime()+86400000).toISOString(),lastEventAt:now.toISOString(),ledger:[],notifications:[],products:fallbackDemoProducts,config,eventCount:0,approvedCount:0,sessionVolumeCents:0,intensity:1,exchangeRates:{...demoExchangeRates}};
 // Six independent blocks support both the selected period and its 90-day comparison.
 session.ledger=Array.from({length:6},(_,block)=>createHistory({...session,seed:seed+block*7549},new Date(now.getTime()-block*31*86400000))).flat().map(withProduct).sort((a,b)=>b.occurredAt.localeCompare(a.occurredAt));
 session.eventCount=session.ledger.length;
 return session;
}
const rates:ExchangeRate[]=(["BRL","USD","EUR"] as Currency[]).flatMap(baseCurrency=>(["BRL","USD","EUR"] as Currency[]).filter(quoteCurrency=>quoteCurrency!==baseCurrency).map(quoteCurrency=>({baseCurrency,quoteCurrency,rate:demoExchangeRates[quoteCurrency]/demoExchangeRates[baseCurrency],source:"Cotações simuladas",observedAt:new Date().toISOString()})));
const unavailable={status:"loading"} as const;
function advanceSession(current:DemoSession):DemoSession{
 const now=new Date(),reconciled=reconcileDemoLedger(current.ledger,now,current.config),next=withProduct(generateNextEvent({...current,ledger:reconciled.ledger},now));
 return {...current,ledger:[next,...reconciled.ledger].slice(0,current.config.memoryLimit),eventCount:current.eventCount+1,lastEventAt:now.toISOString()};
}
export default function LiquidPresentation({theme,onExit}:{theme:"light"|"dark";onExit:()=>void}){
 const [preset,setPreset]=useState<Preset>("normal"),[session,setSession]=useState(()=>createSession("normal")),[paused,setPaused]=useState(false);
 const [period,setPeriod]=useState<PeriodFilter>({preset:"7d"});
 const [visible,setVisible]=useState(()=>!document.hidden);
 useEffect(()=>{const sync=()=>setVisible(!document.hidden);document.addEventListener("visibilitychange",sync);return()=>document.removeEventListener("visibilitychange",sync)},[]);
 useEffect(()=>{
  if(paused||!visible)return;
  const timer=setTimeout(()=>setSession(advanceSession),calculateDynamicInterval(session));
  return()=>clearTimeout(timer);
 },[paused,visible,session]);
 const restart=()=>setSession(createSession(preset));
 const snapshot=useMemo<LiquidSnapshot>(()=>{
  const current=periodBounds(period),previous=previousPeriodBounds(period),today=periodBounds({preset:"today"});
  const list=(start:Date,end:Date)=>session.ledger.filter(r=>{const t=Date.parse(r.occurredAt);return t>=start.getTime()&&t<=end.getTime()});
  return {data:{sales:{status:"ready",value:{current:list(current.start,current.end),previous:list(previous.start,previous.end),today:list(today.start,today.end),sinceVisit:[]}},rates:{status:"ready",value:rates},products:{status:"ready",value:[]},finance:unavailable,subscriptions:unavailable,tax:unavailable},refresh:()=>setSession(advanceSession)};
 },[session,period]);
 return <MotionConfig reducedMotion="user"><div className={"spx-liquid spx-real-app spx-presentation spx-"+theme}>
  <header className="spx-presentation-header"><Brand/><span className="spx-presentation-note">Dados simulados</span><button type="button" className="spx-chip" onClick={onExit}><ArrowLeft size={16}/> Voltar ao painel</button></header>
  <main className="spx-presentation-main"><RealLiquidDashboard snapshot={snapshot} period={period} setPeriod={setPeriod} canFinance={false} canSubscriptions={false} canReports={false} allowedActions={[]} onAction={()=>{}} presentation presentationControls={<div className="spx-presentation-controls"><GlassSelect label="Cenário" className="spx-chip" options={presets} value={preset} onChange={value=>{setPreset(value);setSession(createSession(value));}}/><button type="button" className="spx-chip" aria-label={paused?"Retomar apresentação":"Pausar apresentação"} onClick={()=>setPaused(v=>!v)}>{paused?<Play size={16}/>:<Pause size={16}/>}</button><button type="button" className="spx-chip" aria-label="Reiniciar cenário" onClick={restart}><RotateCcw size={16}/></button></div>}/></main>
 </div></MotionConfig>;
}
