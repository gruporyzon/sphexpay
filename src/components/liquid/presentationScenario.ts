import {createSeededGenerator,fallbackDemoProducts} from '../../demo/demoSimulationEngine'
import {periodBounds,previousPeriodBounds,type FinancialTransaction,type TransactionStatus} from '../../lib/dashboardFinance'
import type {PeriodFilter} from '../../types'

export const presentationPeriods=[{value:'today',label:'Hoje'},{value:'7d',label:'Últimos 7 dias'},{value:'30d',label:'Últimos 30 dias'},{value:'90d',label:'Últimos 90 dias'}] as const
export const paymentOptions=[{value:'Pix',label:'Pix'},{value:'Cartão de crédito',label:'Cartão de crédito'},{value:'Boleto',label:'Boleto'},{value:'Assinatura',label:'Assinatura'}] as const
export const eventOptions=[{value:'approved',label:'Venda aprovada'},{value:'pending',label:'Pagamento pendente'},{value:'declined',label:'Venda recusada'}] as const
export type EventStatus=typeof eventOptions[number]['value']
export type PaymentMethod=typeof paymentOptions[number]['value']
export type PresentationConfig={volume:number;sales:number;approval:number;fee:number;growth:number;period:typeof presentationPeriods[number]['value'];live:boolean;interval:number;notifications:boolean;notifyDeclined:boolean}
const storageKey='spx-private-presentation-config-v1'
export const defaultPresentation:PresentationConfig={volume:48200,sales:120,approval:94,fee:3.5,growth:12.4,period:'7d',live:true,interval:15,notifications:true,notifyDeclined:false}
export const presentationPresets=[{label:'Operação normal',config:defaultPresentation},{label:'Alto volume',config:{...defaultPresentation,volume:248000,sales:420,approval:97,fee:3,growth:22,interval:10}},{label:'Lançamento',config:{...defaultPresentation,volume:780000,sales:800,approval:96,fee:4,growth:65,interval:5}}] as const
export function configError(s:PresentationConfig){
 if(!Number.isFinite(s.volume)||s.volume<1||s.volume>100000000)return 'Informe um volume entre R$ 1 e R$ 100 milhões.'
 if(!Number.isInteger(s.sales)||s.sales<1||s.sales>10000||s.sales>Math.round(s.volume*100))return 'Informe de 1 a 10.000 vendas aprovadas, compatíveis com o volume.'
 if(!Number.isFinite(s.approval)||s.approval<50||s.approval>100)return 'A aprovação deve ficar entre 50% e 100%.'
 if(!Number.isFinite(s.fee)||s.fee<0||s.fee>50)return 'A taxa deve ficar entre 0% e 50%.'
 if(!Number.isFinite(s.growth)||s.growth< -80||s.growth>500)return 'A variação deve ficar entre −80% e +500%.'
 if(!Number.isInteger(s.interval)||s.interval<3||s.interval>120)return 'O intervalo deve ficar entre 3 e 120 segundos.'
 if(!presentationPeriods.some(x=>x.value===s.period))return 'Escolha um período válido.'
 return ''
}
export function readPresentation():PresentationConfig{
 try{const raw=JSON.parse(localStorage.getItem(storageKey)||'null');if(raw&&typeof raw==='object'){const result={...defaultPresentation,...raw};if(!configError(result)&&['live','notifications','notifyDeclined'].every(k=>typeof result[k]==='boolean'))return result}}catch{/* browser storage unavailable */}
 return {...defaultPresentation}
}
export function savePresentation(config:PresentationConfig){if(configError(config))return false;try{localStorage.setItem(storageKey,JSON.stringify(config));return true}catch{return false}}
const format=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'})
export const presentationMoney=(cents:number)=>format.format(cents/100)
export const targetMetrics=(s:PresentationConfig)=>{const gross=Math.round(s.volume*100),attempts=Math.max(s.sales,Math.round(s.sales*100/s.approval));return{gross,net:Math.round(gross*(1-s.fee/100)),ticket:Math.round(gross/s.sales),attempts,approval:s.sales/attempts*100}}
export type PresentationEvent={id:string;status:EventStatus;method:PaymentMethod;cents:number;product:string}
const products=fallbackDemoProducts.filter(x=>x.currency==='BRL')
const methods:PaymentMethod[]=['Pix','Pix','Pix','Cartão de crédito','Cartão de crédito','Boleto','Assinatura']
const customers=['Cliente 01','Cliente 02','Cliente 03','Cliente 04','Cliente 05','Cliente 06','Cliente 07','Cliente 08']
function row(seed:number,index:number,at:number,cents:number,status:TransactionStatus,fee:number):FinancialTransaction{
 const random=createSeededGenerator(seed+index*421),product=products[Math.floor(random()*products.length)],method=methods[Math.floor(random()*methods.length)],time=new Date(at).toISOString();
 return {transactionId:'presentation-'+seed+'-'+index,productId:product.id,productName:product.name,buyerName:customers[index%customers.length],paymentMethod:method,status,amountCents:cents,grossAmountCents:cents,feeCents:status==='approved'?fee:0,netAmountCents:status==='approved'?cents-fee:0,currency:'BRL',occurredAt:time,demo:true,updatedAt:time,commissionCents:0,discountCents:0}
}
function makeRows(config:PresentationConfig,seed:number,bounds:{start:Date;end:Date},gross:number,count:number,now:Date){
 const random=createSeededGenerator(seed),rows:FinancialTransaction[]=[],metrics=targetMetrics({...config,volume:gross/100,sales:count}),end=Math.min(now.getTime(),bounds.end.getTime()),start=bounds.start.getTime();
 let remaining=gross,allocatedFee=0;
 for(let i=0;i<count;i++){const left=count-i,average=remaining/left,cents=left===1?remaining:Math.max(1,Math.min(remaining-left+1,Math.round(average*(.65+random()*.7)))),fee=Math.round((gross-remaining+cents)*(gross-metrics.net)/gross)-allocatedFee;remaining-=cents;allocatedFee+=fee;
  const at=start+Math.floor(Math.max(0,end-start)*Math.pow(random(),.82));rows.push(row(seed,i,at,cents,'approved',fee));}
 for(let i=count;i<metrics.attempts;i++){const at=start+Math.floor(Math.max(0,end-start)*random());rows.push(row(seed,i,at,Math.max(1,Math.round(gross/count*(.65+random()*.7))),'declined',0));}
 return rows;
}
export function createPresentationRows(config:PresentationConfig,seed=Date.now(),now=new Date()){
 const period:PeriodFilter={preset:config.period},gross=Math.round(config.volume*100),previousGross=Math.max(1,Math.round(gross/(1+config.growth/100))),previousSales=Math.max(1,Math.min(10000,previousGross,Math.round(config.sales*previousGross/gross)));
 return [...makeRows(config,seed,periodBounds(period,now),gross,config.sales,now),...makeRows(config,seed+179,previousPeriodBounds(period,now),previousGross,previousSales,now)].sort((a,b)=>b.occurredAt.localeCompare(a.occurredAt))
}
export function createPresentationEvent(config:PresentationConfig,index:number,seed:number,now=new Date()):FinancialTransaction{
 const random=createSeededGenerator(seed+index*73),cents=Math.max(1,Math.round(targetMetrics(config).ticket*(.65+random()*.7))),status= random()*100<config.approval?'approved':'declined';
 return row(seed,index,now.getTime(),cents,status,Math.round(cents*config.fee/100))
}
export function eventFromRow(r:FinancialTransaction):PresentationEvent{return {id:r.transactionId,status:r.status==='approved'?'approved':r.status==='pending'?'pending':'declined',method:paymentOptions.some(x=>x.value===r.paymentMethod)?r.paymentMethod as PaymentMethod:'Pix',cents:r.grossAmountCents??r.amountCents,product:r.productName}}

// Histórico completo da apresentação: o período configurado e o anterior batem
// exatamente com o que foi pedido; antes disso, 180 dias no mesmo ritmo do período
// anterior, para que qualquer filtro (hoje, 7, 30 ou 90 dias) tenha números coerentes.
export function createPresentationLedger(config:PresentationConfig,seed=Date.now(),now=new Date()){
 const rows=createPresentationRows(config,seed,now),period:PeriodFilter={preset:config.period}
 const previous=previousPeriodBounds(period,now),length=Math.max(3600000,previous.end.getTime()-previous.start.getTime())
 const gross=Math.round(config.volume*100),previousGross=Math.max(1,Math.round(gross/(1+config.growth/100))),previousSales=Math.max(1,Math.min(10000,previousGross,Math.round(config.sales*previousGross/gross)))
 const horizon=now.getTime()-180*86400000,random=createSeededGenerator(seed+911)
 const blocks=Math.min(60,Math.ceil((previous.start.getTime()-horizon)/length)),perBlock=Math.max(20,Math.floor(15000/Math.max(1,blocks)))
 let end=previous.start.getTime()-1,block=0
 while(end>horizon&&block<blocks){
  const start=Math.max(horizon,end-length+1),share=(end-start+1)/length,drift=.82+random()*.22
  const count=Math.max(1,Math.min(perBlock,Math.round(previousSales*share*drift))),value=Math.max(count,Math.round(previousGross*share*drift))
  rows.push(...makeRows(config,seed+1000+block*37,{start:new Date(start),end:new Date(end)},value,count,now).map(r=>({...r,transactionId:r.transactionId+'-h'+block})))
  end=start-1;block++
 }
 return rows.sort((a,b)=>b.occurredAt.localeCompare(a.occurredAt))
}
