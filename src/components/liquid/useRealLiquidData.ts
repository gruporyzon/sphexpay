import {useEffect,useState,useCallback} from "react";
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
type Data={sales:Resource<Sales>;rates:Resource<ExchangeRate[]>;products:Resource<Product[]>;finance:Resource<StripeConnectFinance>;subscriptions:Resource<SubscriptionDataset>;tax:Resource<TaxSettings>};
const loading=():Data=>({sales:{status:"loading"},rates:{status:"loading"},products:{status:"loading"},finance:{status:"loading"},subscriptions:{status:"loading"},tax:{status:"loading"}});
export function useRealLiquidData(sellerId:string,period:PeriodFilter,visitStart:string,permissions:{finance:boolean;subscriptions:boolean;products:boolean}) {
 const [version,setVersion]=useState(0);
 const refresh=useCallback(()=>setVersion(v=>v+1),[]);
 const key=JSON.stringify([sellerId,period,visitStart,permissions.finance,permissions.subscriptions,permissions.products,version]);
 const [state,setState]=useState<{key:string;data:Data}>({key:"",data:loading()});
 useEffect(()=>{
  let active=true;
  const {start,end}=periodBounds(period),before=previousPeriodBounds(period),today=periodBounds({preset:"today"});
  const load=async<K extends keyof Data,T>(field:K,fn:()=>Promise<T>)=>{
   let result:Resource<T>;try{result={status:"ready",value:await fn()}}catch{result={status:"error"}}
   if(active)setState(s=>({key,data:{...(s.key===key?s.data:loading()),[field]:result}}));
  };
  setState({key,data:loading()});
  void load("sales",async()=>{
   const [current,previous,todayRows,sinceVisit]=await Promise.all([dashboardService.loadTransactions(sellerId,start,end),dashboardService.loadTransactions(sellerId,before.start,before.end),dashboardService.loadTransactions(sellerId,today.start,today.end),dashboardService.loadTransactions(sellerId,new Date(visitStart),new Date())]);
   const clean=(rows:FinancialTransaction[])=>normalizeTransactions(rows.filter(r=>r.ownerId===sellerId&&!r.demo));
   return{current:clean(current),previous:clean(previous),today:clean(todayRows),sinceVisit:clean(sinceVisit)};
  });
  void load("rates",()=>dashboardService.loadRates());
  if(permissions.products)void load("products",()=>productService.list(sellerId));
  if(permissions.finance){void load("finance",()=>stripeConnectService.finance());void load("tax",()=>taxService.getSettings(sellerId));}
  if(permissions.subscriptions)void load("subscriptions",()=>subscriptionService.load(sellerId));
  return()=>{active=false};
 },[key,sellerId,period,visitStart,permissions.finance,permissions.products,permissions.subscriptions]);
 useEffect(()=>{
  let timer:ReturnType<typeof setTimeout>|undefined;
  const schedule=()=>{clearTimeout(timer);timer=setTimeout(refresh,450)};
  const channel=dashboardService.subscribe(sellerId,()=>schedule(),()=>{});
  const interval=setInterval(refresh,60000);
  return()=>{clearTimeout(timer);clearInterval(interval);void channel?.unsubscribe()};
 },[sellerId,refresh]);
 return {data:state.key===key?state.data:loading(),refresh};
}
