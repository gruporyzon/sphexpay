import {useEffect,useState,useCallback,useMemo,useRef} from "react";
import {dashboardService} from "../../services/dashboardService";
import {productService} from "../../services/productService";
import {stripeConnectService,type StripeConnectFinance} from "../../services/stripeConnectService";
import {subscriptionService} from "../../features/subscriptions/subscriptionService";
import type {SubscriptionDataset} from "../../features/subscriptions/types";
import {taxService,type TaxSettings} from "../../features/finance/taxService";
import {periodBounds,previousPeriodBounds,normalizeTransactions,type FinancialTransaction,type ExchangeRate} from "../../lib/dashboardFinance";
import type {PeriodFilter,Product} from "../../types";

type Resource<T> = {status:"loading"}|{status:"error"}|{status:"ready";value:T};
export const ready=<T,>(r:Resource<T>)=>r.status==="ready"?r.value:undefined;
type Sales={current:FinancialTransaction[];previous:FinancialTransaction[];today:FinancialTransaction[];sinceVisit:FinancialTransaction[]};
type Auxiliary={rates:Resource<ExchangeRate[]>;products:Resource<Product[]>;finance:Resource<StripeConnectFinance>;subscriptions:Resource<SubscriptionDataset>;tax:Resource<TaxSettings>};
type Data=Auxiliary&{sales:Resource<Sales>};
export type LiquidSnapshot={data:Data;refresh:()=>void};
const loadingAux=():Auxiliary=>({rates:{status:"loading"},products:{status:"loading"},finance:{status:"loading"},subscriptions:{status:"loading"},tax:{status:"loading"}});
const loadingSales:Resource<Sales>={status:"loading"};
const initialAux=loadingAux();

// Most periods already contain today's transactions and the last-visit window.
// Reuse those rows rather than querying the same payment history 3 times.
export async function loadLiquidSales(sellerId:string,period:PeriodFilter,visitStart:string){
 const now=new Date(),current=periodBounds(period,now),previous=previousPeriodBounds(period,now),today=periodBounds({preset:"today"},now);
 const visit=new Date(visitStart),visitDate=Number.isFinite(visit.getTime())&&visit<=now?visit:now;
 const contains=(start:Date,end:Date)=>current.start<=start&&current.end>=end;
 const clean=(rows:FinancialTransaction[])=>normalizeTransactions(rows.filter(r=>r.ownerId===sellerId&&!r.demo));
 const inside=(rows:FinancialTransaction[],start:Date,end:Date)=>rows.filter(r=>{const at=new Date(r.occurredAt);return at>=start&&at<=end});
 const currentRows=dashboardService.loadTransactions(sellerId,current.start,current.end).then(clean);
 const [rows,before,todayRows,sinceVisit]=await Promise.all([
  currentRows,
  dashboardService.loadTransactions(sellerId,previous.start,previous.end).then(clean),
  contains(today.start,today.end)?currentRows.then(r=>inside(r,today.start,today.end)):dashboardService.loadTransactions(sellerId,today.start,today.end).then(clean),
  contains(visitDate,now)?currentRows.then(r=>inside(r,visitDate,now)):dashboardService.loadTransactions(sellerId,visitDate,now).then(clean),
 ]);
 return {current:rows,previous:before,today:todayRows,sinceVisit};
}

export function useRealLiquidData(sellerId:string,period:PeriodFilter,visitStart:string,permissions:{finance:boolean;subscriptions:boolean;products:boolean},enabled=true):LiquidSnapshot {
 const [salesVersion,setSalesVersion]=useState(0),[auxVersion,setAuxVersion]=useState(0);
 const activeSales=useRef(0),queued=useRef(false);
 const refresh=useCallback(()=>{setSalesVersion(v=>v+1);setAuxVersion(v=>v+1)},[]);
 const scheduleSales=useCallback(()=>{if(activeSales.current){queued.current=true;return}setSalesVersion(v=>v+1)},[]);
 const salesKey=JSON.stringify([sellerId,period,visitStart]),auxKey=JSON.stringify([sellerId,permissions.finance,permissions.subscriptions,permissions.products]);
 const [sales,setSales]=useState<{key:string;value:Resource<Sales>}>({key:"",value:loadingSales});
 const [aux,setAux]=useState<{key:string;value:Auxiliary}>({key:"",value:initialAux});
 const periodPreset=period.preset,periodFrom=period.from,periodTo=period.to;
 useEffect(()=>{
  if(!enabled)return;
  let active=true;activeSales.current++;
  setSales(s=>s.key===salesKey?s:{key:salesKey,value:loadingSales});
  void loadLiquidSales(sellerId,{preset:periodPreset,from:periodFrom,to:periodTo},visitStart).then(value=>{
   if(active)setSales({key:salesKey,value:{status:"ready",value}});
  }).catch(()=>{if(active)setSales({key:salesKey,value:{status:"error"}})}).finally(()=>{
   activeSales.current=Math.max(0,activeSales.current-1);
   if(active&&queued.current&&!activeSales.current){queued.current=false;scheduleSales()}
  });
  return()=>{active=false;queued.current=false;};
 },[enabled,salesKey,salesVersion,sellerId,periodPreset,periodFrom,periodTo,visitStart,scheduleSales]);
 useEffect(()=>{
  if(!enabled)return;
  let active=true;
  const load=async<K extends keyof Auxiliary,T>(field:K,fn:()=>Promise<T>)=>{
   let result:Resource<T>;try{result={status:"ready",value:await fn()}}catch{result={status:"error"}}
   if(active)setAux(s=>({key:auxKey,value:{...(s.key===auxKey?s.value:loadingAux()),[field]:result}}));
  };
  setAux(s=>s.key===auxKey?s:{key:auxKey,value:loadingAux()});
  void load("rates",()=>dashboardService.loadRates());
  if(permissions.products)void load("products",()=>productService.list(sellerId));
  if(permissions.finance){void load("finance",()=>stripeConnectService.finance());void load("tax",()=>taxService.getSettings(sellerId));}
  if(permissions.subscriptions)void load("subscriptions",()=>subscriptionService.load(sellerId));
  return()=>{active=false};
 },[enabled,auxKey,auxVersion,sellerId,permissions.finance,permissions.products,permissions.subscriptions]);
 useEffect(()=>{
  if(!enabled)return;
  let timer:ReturnType<typeof setTimeout>|undefined,lastRefresh=Date.now();
  const schedule=()=>{if(document.hidden||timer)return;timer=setTimeout(()=>{timer=undefined;scheduleSales()},1200)};
  const refreshVisible=()=>{if(document.hidden)return;lastRefresh=Date.now();scheduleSales();setAuxVersion(v=>v+1)};
  const visibility=()=>{if(!document.hidden&&Date.now()-lastRefresh>60000)refreshVisible()};
  const channel=dashboardService.subscribe(sellerId,schedule,()=>{});
  const interval=setInterval(refreshVisible,60000);
  document.addEventListener("visibilitychange",visibility);
  return()=>{clearTimeout(timer);clearInterval(interval);document.removeEventListener("visibilitychange",visibility);void channel?.unsubscribe()};
 },[enabled,sellerId,scheduleSales]);
 const data=useMemo<Data>(()=>({...(enabled&&aux.key===auxKey?aux.value:initialAux),sales:enabled&&sales.key===salesKey?sales.value:loadingSales}),[enabled,aux,auxKey,sales,salesKey]);
 return {data,refresh};
}
