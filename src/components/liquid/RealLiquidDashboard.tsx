import {Fragment,useMemo,useState,type ReactNode} from "react";
import {ArrowRight,CalendarDays,CircleDollarSign,CreditCard,Wallet,ShieldCheck,RefreshCw,AlertCircle} from "lucide-react";
import {Link} from "react-router-dom";
import {KpiCard} from "./KpiCard";
import {Chart} from "./Chart";
import {GlassSelect} from "./GlassSelect";
import {QuickActions} from "./Navigation";
import {ready,type LiquidSnapshot} from "./useRealLiquidData";
import {convertCents,seriesFromTransactions,previousPeriodBounds,type Currency,type FinancialTransaction,type ExchangeRate} from "../../lib/dashboardFinance";
import {summarizeTransactions,balanceFor} from "../../features/finance/financeSummary";
import {monthlyRecurringCents} from "../../features/subscriptions/subscriptionService";
import {summarizeTaxReserve} from "../../features/finance/taxService";
import type {PeriodFilter} from "../../types";

const periods=[{value:"today",label:"Hoje"},{value:"7d",label:"Últimos 7 dias"},{value:"30d",label:"Últimos 30 dias"},{value:"90d",label:"Últimos 90 dias"}] as const;
const currencies=[{value:"BRL",label:"BRL · Real"},{value:"USD",label:"USD · Dólar"},{value:"EUR",label:"EUR · Euro"}] as const;
const formatters=new Map<string,Intl.NumberFormat>();
const fmt=(cents:number,currency:Currency,compact=false)=>{
 const abbreviated=compact&&Math.abs(cents)>=100000000,key=currency+":"+abbreviated;
 let formatter=formatters.get(key);
 if(!formatter){formatter=new Intl.NumberFormat("pt-BR",{style:"currency",currency,notation:abbreviated?"compact":"standard",minimumFractionDigits:abbreviated?0:2,maximumFractionDigits:abbreviated?1:2});formatters.set(key,formatter)}
 return formatter.format(cents/100);
};
const change=(now:number,before:number)=>before>0?(now/before-1)*100:null;
const dayFormatter=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo",day:"2-digit",month:"2-digit",year:"numeric"});
const day=(date:Date)=>dayFormatter.format(date);
function convertRows(rows:FinancialTransaction[],currency:Currency,rates:ExchangeRate[]){
 return rows.map(row=>{
  const cv=(v:number)=>{const x=convertCents(v,row.currency,currency,rates);if(!x||!Number.isFinite(x.amountCents))throw Error("Cotação indisponível");return x.amountCents};
  return {...row,currency,amountCents:cv(row.amountCents),feeCents:cv(row.feeCents),grossAmountCents:cv(row.grossAmountCents??row.amountCents),netAmountCents:cv(row.netAmountCents??row.amountCents-row.feeCents)};
 });
}
type Props={snapshot:LiquidSnapshot;period:PeriodFilter;setPeriod:(period:PeriodFilter)=>void;canFinance:boolean;canSubscriptions:boolean;canReports:boolean;allowedActions:string[];onAction:(name:string)=>void;presentation?:boolean;presentationControls?:ReactNode};
const statuses={approved:"Aprovada",pending:"Pendente",declined:"Recusada",refunded:"Reembolsada",chargeback:"Contestada"};
export function RealLiquidDashboard({snapshot,period,setPeriod,canFinance,canSubscriptions,canReports,allowedActions,onAction,presentation=false,presentationControls}:Props){
 const {data,refresh}=snapshot;
 const [currency,setCurrency]=useState<Currency>("BRL"),[product,setProduct]=useState(""),[mode,setMode]=useState("Receita");
 const sales=ready(data.sales),products=ready(data.products),finance=ready(data.finance),sub=ready(data.subscriptions),tax=ready(data.tax);
 const allProducts=useMemo(()=>{
  const map=new Map((products??[]).map(p=>[p.id,p.name]));
  for(const rows of [sales?.current??[],sales?.previous??[]])for(const row of rows)if(row.productId)map.set(row.productId,row.productName);
  return map;
 },[products,sales]);
 const filter=(rows:FinancialTransaction[])=>rows.filter(row=>!product||row.productId===product);
 const calculated=useMemo(()=>{
  if(!sales)return null;
  try{
   const rates=(ready(data.rates)??[]).filter(r=>Number.isFinite(r.rate)&&r.rate>0);
   const current=convertRows(sales.current.filter(r=>!product||r.productId===product),currency,rates);
   const previous=convertRows(sales.previous.filter(r=>!product||r.productId===product),currency,rates);
   const prior=previousPeriodBounds(period);
   // Graph and gross KPIs share the exact same approved gross amounts.
   const points=seriesFromTransactions(current.map(r=>({...r,amountCents:r.grossAmountCents??r.amountCents})),period);
   const compare=seriesFromTransactions(previous.map(r=>({...r,amountCents:r.grossAmountCents??r.amountCents})),{preset:"custom",from:day(prior.start),to:day(prior.end)});
   const metrics=summarizeTransactions(current,currency),before=summarizeTransactions(previous,currency);
   const totals=new Map<string,number>();
   for(const r of current)if(r.status==="approved")totals.set(r.paymentMethod,(totals.get(r.paymentMethod)??0)+(r.grossAmountCents??r.amountCents));
   const methods=Array.from(totals,([name,amount])=>({name,amount})).sort((a,b)=>b.amount-a.amount);
   return{metrics,before,points,compare,methods};
  }catch{return null}
 },[sales,data.rates,currency,period,product]);
 const money=(value:number)=>fmt(value,currency,true),percentage=(value:number)=>value.toLocaleString("pt-BR",{maximumFractionDigits:1})+"%";
 const periodText=periods.find(p=>p.value===period.preset)?.label??"Período selecionado";
 const liveBalance=finance?.mode==="live"&&finance.connected;
 const financeNote=data.finance.status==="loading"?"Carregando…":data.finance.status==="error"?"Não foi possível consultar o saldo":finance?.mode==="test"?"Ambiente de teste · saldo real indisponível":"Conecte sua conta de pagamentos";
 const subscriptions=sub&&!sub.truncated?sub.items.filter(r=>!product||r.productId===product):undefined;
 const taxSummary=sales&&tax?summarizeTaxReserve(filter(sales.current),tax.reserveBps):undefined;
 const rows=filter(sales?.current??[]).slice(0,5);
 const loading=data.sales.status==="loading"||Boolean(sales&&data.rates.status==="loading");
 const balanceCard=canFinance&&<button type="button" className="spx-mobile-balance" onClick={()=>onAction("Financeiro")} aria-label="Saldo disponível · abrir Financeiro"><span className="spx-balance-icon"><Wallet size={20}/></span><span className="spx-balance-copy"><span>Saldo disponível</span><strong>{liveBalance?money(balanceFor(finance.balance.available,currency)):financeNote}</strong></span><ArrowRight size={17}/></button>;
 const cards=calculated&&[{label:"Volume processado",value:calculated.metrics.grossCents,before:calculated.before.grossCents,hero:true,format:money},{label:"Receita líquida",value:calculated.metrics.netCents,before:calculated.before.netCents,icon:Wallet,format:money},{label:"Taxa de aprovação",value:calculated.metrics.approvalRate,before:calculated.before.approvalRate,icon:ShieldCheck,format:percentage},{label:"Ticket médio",value:calculated.metrics.averageTicketCents,before:calculated.before.averageTicketCents,icon:CreditCard,format:money}];
 return <div className="spx-content spx-real-dashboard w-full">
  <div className="spx-title-row"><div><h1>Visão geral</h1><p>{presentation?"Acompanhe a evolução dos indicadores deste cenário.":"Acompanhe os resultados e o desempenho da sua operação."}</p></div>{!presentation&&<div className="spx-tabs"><button aria-pressed="true" onClick={()=>onAction("Visão geral")}>Operacional</button>{canFinance&&<button onClick={()=>onAction("Financeiro")}>Financeiro</button>}{canReports&&<button onClick={()=>onAction("Relatórios")}>Relatórios</button>}</div>}{presentation&&presentationControls}</div>
  <div className="spx-filters"><div className="spx-filter-left"><span className="spx-filter-label">Filtros</span><GlassSelect label="Moeda" className="spx-chip spx-currency-filter" options={currencies} value={currency} onChange={setCurrency} icon={<CircleDollarSign size={16}/>}/><GlassSelect label="Período" className="spx-chip spx-period-filter" options={periods} value={period.preset} onChange={value=>setPeriod({preset:value})} icon={<CalendarDays size={16}/>}/><GlassSelect label="Produto" className="spx-chip spx-real-product-filter" options={[{value:"",label:"Todos os produtos"},...Array.from(allProducts,([value,label])=>({value,label}))]} value={product} onChange={setProduct}/></div><button className="spx-chip spx-refresh-filter" onClick={refresh} aria-label="Atualizar indicadores"><RefreshCw size={16}/></button></div>
  {data.products.status==="error"&&<p role="status" className="spx-muted">Não foi possível carregar o catálogo completo.</p>}
  {loading?<div className="spx-kpis spx-real-kpis" aria-busy="true" aria-label="Carregando indicadores"><div className="spx-skeleton spx-primary-skeleton"/>{balanceCard}{[1,2,3].map(i=><div className="spx-skeleton" key={i}/>)}</div>:cards?<><div className="spx-kpis spx-real-kpis">{cards.map((card,index)=><Fragment key={card.label}><KpiCard {...card} index={index} delta={change(card.value,card.before)} period="vs período anterior" matrix={calculated!.points.map(p=>p.revenueCents)}/>{index===0&&balanceCard}</Fragment>)}</div><div className="spx-chart-wrap"><Chart key={period.preset+product+mode} data={calculated!.points.map(p=>mode==="Receita"?p.revenueCents:p.sales)} comparison={calculated!.compare.map(p=>mode==="Receita"?p.revenueCents:p.sales)} axisLabels={calculated!.points.map(p=>p.label)} currency={currency} mode={mode} onModeChange={setMode} period={periodText} days={calculated!.points.length} formatValue={(v,compact)=>fmt(v,currency,compact)}/></div></>:<div className="spx-panel spx-error" role="alert"><AlertCircle/><div><b>Indicadores indisponíveis</b><p>{data.sales.status==="error"?"Não foi possível consultar as transações.":"Não foi possível converter todos os valores na moeda escolhida."}</p></div><button className="spx-chip" onClick={refresh}>Tentar novamente</button></div>}
  {!cards&&!loading&&canFinance&&<div className="spx-mobile-balance-fallback">{balanceCard}</div>}
  {allowedActions.length>0&&<QuickActions allowed={allowedActions} onAction={onAction}/>}
  <div className="spx-detail-grid">
  <section className="spx-panel spx-recent"><div className="spx-panel-head"><div><h2>Últimas transações</h2><p>Movimentações recentes</p></div>{!presentation&&<Link className="spx-text-button" to="/app/vendas">Ver todas <ArrowRight size={16}/></Link>}</div>
   <div className="spx-tx-head"><span>Cliente / produto</span><span>Método</span><span>Status</span><span>Valor</span><span>Hora</span></div>
   {data.sales.status!=="ready"?<p>{data.sales.status==="error"?"Transações indisponíveis":"Carregando…"}</p>:rows.length?rows.map(row=>{
    const cells=<><div><b>{row.buyerName||"Comprador não informado"}</b><small>{row.productName}</small></div><span>{row.paymentMethod}</span><span className={"spx-status "+(row.status==="approved"?"spx-positive":row.status==="declined"?"spx-negative":"")}>{statuses[row.status]??row.status}</span><b>{fmt(row.amountCents,row.currency)}</b><small>{new Date(row.occurredAt).toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}</small></>;
    return presentation?<div className="spx-transaction-row" key={row.transactionId}>{cells}</div>:<Link className="spx-transaction-row" key={row.transactionId} to={"/app/vendas/"+encodeURIComponent(row.transactionId)}>{cells}</Link>;
   }):<div className="spx-empty"><CreditCard size={24}/><b>Nenhuma transação no período</b><p>As vendas da sua conta aparecerão aqui.</p></div>}
   </section>
   <section className="spx-panel spx-methods"><div className="spx-panel-head"><div><h2>Métodos de pagamento</h2><p>Distribuição por volume processado</p></div></div>{calculated?.methods.length?calculated.methods.map(method=>{const share=calculated.metrics.grossCents?method.amount/calculated.metrics.grossCents*100:0;return <div className="spx-method-row" key={method.name}><div><span>{method.name}</span><b>{percentage(share)}</b></div><div className="spx-method-track"><i style={{width:share+"%",background:"var(--spx-brand)"}}/></div></div>}):<div className="spx-empty"><p>{calculated?"Nenhuma venda aprovada no período.":"Indicadores indisponíveis."}</p></div>}</section>
   {canSubscriptions&&<section className="spx-panel spx-small-panel"><h2>Assinaturas ativas</h2><div className="spx-small-value"><strong>{subscriptions?subscriptions.filter(r=>r.status==="active").length:"—"}</strong></div><div className="spx-small-footer"><span>MRR · BRL (estimado)</span><b>{subscriptions?fmt(monthlyRecurringCents(subscriptions),"BRL"):"—"}</b></div>{!subscriptions&&<p>{sub?.truncated?"Histórico incompleto; total não exibido.":data.subscriptions.status==="loading"?"Carregando…":"Não foi possível consultar assinaturas."}</p>}</section>}
   {canFinance&&<><section className="spx-panel spx-small-panel"><h2>Saldo a liberar</h2><div className="spx-small-value"><strong>{liveBalance?money(balanceFor(finance.balance.pending,currency)):"—"}</strong></div><p>{liveBalance?"Saldo da conta · sem filtro de período ou produto":financeNote}</p></section><section className="spx-panel spx-small-panel"><h2>Reserva de imposto</h2><div className="spx-small-value"><strong>{taxSummary?fmt(taxSummary.reserveCents,"BRL"):"—"}</strong></div><p>{taxSummary?"Estimativa em BRL; nenhum valor é retido.":data.tax.status==="error"?"Configuração fiscal indisponível.":"Carregando…"}</p></section></>}
  </div>
 </div>
}
