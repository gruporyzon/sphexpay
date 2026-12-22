import {getStripe,getStripeMode} from '../stripe/client.js'
import {findConnection} from '../stripe/connect.js'
import {apnsConfiguration,sendIosToUser} from './apns.js'

const dateMs=date=>Date.parse(date+'T00:00:00-03:00')
const DAY=86400000
const currencyMap=()=>new Map()
const add=(map,currency,cents)=>{const c=String(currency||'').toUpperCase();if(/^[A-Z]{3}$/.test(c)&&Number.isFinite(Number(cents)))map.set(c,(map.get(c)||0)+Number(cents))}
const money=(map)=>[...map.entries()].map(([currency,amount])=>new Intl.NumberFormat('pt-BR',{style:'currency',currency}).format(amount/100)).join(' + ')||'0'
const real=row=>row.metadata?.stripe_mode!=='test'
async function pages(factory){
 const result=[]
 for(let i=0;i<100_000;i+=500){const {data,error}=await factory().range(i,i+499);if(error)throw new Error('SUMMARY_QUERY_FAILED');result.push(...(data||[]));if(data.length<500)return result}
 throw new Error('SUMMARY_TOO_LARGE')
}
export async function buildIosSummary(client,userId,date,options={}){
 const start=dateMs(date),end=start+DAY,tomorrow=end+DAY,iso=n=>new Date(n).toISOString(),from=iso(start),to=iso(end)
 const paid=(await pages(()=>client.from('payment_transactions').select('id,amount_cents,currency,metadata').eq('user_id',userId).eq('provider','stripe').gte('approved_at',from).lt('approved_at',to).order('id'))).filter(real)
 const totals=currencyMap(),refunds=currencyMap(),release=currencyMap()
 for(const row of paid)add(totals,row.currency,row.amount_cents)
 let refundsCount=0,refundsKnown=false,releaseKnown=false
 // Stripe is authoritative for both partial refunds and the date money becomes available.
 try{
  if(getStripeMode()!=='live')throw new Error('NOT_LIVE')
  const connection=await findConnection(client,userId)
  if(!connection)throw new Error('NOT_CONNECTED')
  const stripe=options.stripe||getStripe(),opts={stripeAccount:connection.stripe_account_id}
  try{
   for await(const refund of stripe.refunds.list({created:{gte:start/1000,lt:end/1000},limit:100},opts)){
    if(refund.status!=='succeeded'||typeof refund.payment_intent!=='string')continue
    const {data,error}=await client.from('payment_transactions').select('id,metadata').eq('user_id',userId).eq('provider','stripe').eq('metadata->>payment_intent_id',refund.payment_intent).limit(1)
    if(error)throw new Error('REFUND_QUERY_FAILED')
    if(data?.some(real)){refundsCount++;add(refunds,refund.currency,refund.amount)}
   }
   refundsKnown=true
  }catch{/* Never report an incomplete amount as zero. */}
  try{
   let scanned=0
   for await(const tx of stripe.balanceTransactions.list({limit:100},opts)){
    if(++scanned>2000)throw new Error('RELEASE_QUERY_TOO_LARGE')
    if(tx.status==='pending'&&tx.available_on>=end/1000&&tx.available_on<tomorrow/1000)add(release,tx.currency,tx.net)
   }
   releaseKnown=true
  }catch{/* Never use payout estimates as a balance release. */}
 }catch{}
 return{title:'Resumo do dia',body:`${paid.length} vendas: ${money(totals)}\nReembolsos: ${refundsKnown?refundsCount+' · '+money(refunds):'indisponível'}\nLibera amanhã (prev.): ${releaseKnown?money(release):'indisponível'}`}
}
export async function notifyIosSummary(client,date,options={}){
 if(!apnsConfiguration())return{sent:0,skipped:true}
 const devices=await pages(()=>client.from('ios_push_devices').select('user_id').order('user_id').order('token'))
 let sent=0
 for(const userId of new Set(devices.map(x=>x.user_id))){
  try{
   const {data:pref,error}=await client.from('revenue_reminder_settings').select('enabled,hours').eq('user_id',userId).maybeSingle()
   if(error||pref?.enabled===false||pref?.hours&&!pref.hours.includes(20))continue
   const msg=await buildIosSummary(client,userId,date,options)
   const result=await sendIosToUser({client,userId,eventId:'ios-summary:'+date,kind:'summary',...msg})
   sent+=result.sent
  }catch{/* isolate sellers and do not send guesses */}
 }
 return{sent}
}
