import {ConnectError,assertConnectionMode,findConnection} from './connect.js'
import {getStripe,getStripeMode} from './client.js'

// Saldo, agenda de repasses e repasses da conta Stripe conectada do vendedor.
// Somente leitura: os repasses são automáticos e feitos pela Stripe para a conta
// bancária cadastrada no onboarding. Nenhum dado bancário completo sai daqui.
const PAYOUT_STATUS=new Set(['paid','pending','in_transit','canceled','failed'])
const iso=seconds=>Number.isFinite(seconds)?new Date(seconds*1000).toISOString():null
const amounts=list=>(Array.isArray(list)?list:[]).map(item=>({amountCents:Number(item.amount)||0,currency:String(item.currency||'brl').toUpperCase()}))
const destination=value=>value&&typeof value==='object'?{bankName:typeof value.bank_name==='string'?value.bank_name:null,last4:typeof value.last4==='string'?value.last4:null}:null

export const safePayout=payout=>({
 id:String(payout.id),amountCents:Number(payout.amount)||0,currency:String(payout.currency||'brl').toUpperCase(),
 status:PAYOUT_STATUS.has(payout.status)?payout.status:'pending',automatic:Boolean(payout.automatic),
 createdAt:iso(payout.created),arrivalDate:iso(payout.arrival_date),
 failureMessage:payout.status==='failed'&&typeof payout.failure_message==='string'?payout.failure_message:null,
 destination:destination(payout.destination)
})

// Vendas ainda em liberação, somadas por dia: quanto entra e quando. Só valores líquidos e datas, sem dado do comprador.
export const upcomingOf=(transactions,now=Date.now())=>{
 const days=new Map()
 for(const item of transactions||[]){
  if(item?.status!=='pending'||String(item.type).startsWith('payout')||!Number.isInteger(item.net)||!Number.isFinite(item.available_on)||item.available_on*1000<=now)continue
  const currency=String(item.currency||'brl').toUpperCase(),availableOn=iso(item.available_on),key=currency+availableOn.slice(0,10)
  const day=days.get(key)||{availableOn,currency,amountCents:0,count:0}
  day.amountCents+=item.net;if(item.type==='charge'||item.type==='payment')day.count+=1;days.set(key,day)
 }
 return[...days.values()].filter(day=>day.amountCents>0).sort((a,b)=>a.availableOn.localeCompare(b.availableOn))
}
// Até 300 lançamentos dos últimos 45 dias. Se a Stripe falhar aqui, o saldo continua aparecendo, só sem as datas.
const loadUpcoming=async(stripe,options)=>{
 try{
  const created={gte:Math.floor(Date.now()/1000)-45*86400},all=[];let starting_after
  for(let page=0;page<3;page++){
   const list=await stripe.balanceTransactions.list({limit:100,created,...(starting_after?{starting_after}:{})},options)
   all.push(...(list.data||[]));if(!list.has_more||!list.data?.length)break
   starting_after=list.data[list.data.length-1].id
  }
  return upcomingOf(all)
 }catch(error){console.warn('stripe_upcoming_unavailable',error?.type||'unknown');return[]}
}

const scheduleOf=account=>{
 const schedule=account?.settings?.payouts?.schedule||{}
 return{interval:['manual','daily','weekly','monthly'].includes(schedule.interval)?schedule.interval:null,delayDays:Number.isFinite(schedule.delay_days)?schedule.delay_days:null,weeklyAnchor:typeof schedule.weekly_anchor==='string'?schedule.weekly_anchor:null,monthlyAnchor:Number.isFinite(schedule.monthly_anchor)?schedule.monthly_anchor:null}
}

// Taxa da plataforma por venda (pontos-base) e métodos ativos na conta, para "Minhas taxas".
export const platformFeeBps=()=>{const raw=process.env.STRIPE_PLATFORM_FEE_BPS;return raw&&/^\d+$/.test(raw)&&Number(raw)<=10000?Number(raw):null}
const methodsOf=capabilities=>({card:capabilities?.card_payments==='active',pix:capabilities?.pix_payments==='active',boleto:capabilities?.boleto_payments==='active'})

export async function loadConnectedFinance(database,user,stripe=getStripe()){
 const mode=getStripeMode(),connection=await findConnection(database,user.id)
 if(!connection)return{mode,connected:false,payoutsEnabled:false,balance:{available:[],pending:[]},schedule:null,payouts:[],upcoming:[],platformFeeBps:platformFeeBps(),methods:methodsOf(null)}
 assertConnectionMode(connection)
 if(connection.user_id!==user.id)throw new ConnectError('CONNECT_OWNERSHIP_MISMATCH',403,'Conta de pagamentos incompatível com o usuário.')
 const options={stripeAccount:connection.stripe_account_id}
 try{
  const [account,balance,payouts,upcoming]=await Promise.all([
   stripe.accounts.retrieve(connection.stripe_account_id),
   stripe.balance.retrieve({},options),
   stripe.payouts.list({limit:30,expand:['data.destination']},options),
   loadUpcoming(stripe,options)
  ])
  if(account.id!==connection.stripe_account_id||(account.metadata?.sphex_user_id&&account.metadata.sphex_user_id!==user.id))throw new ConnectError('CONNECT_OWNERSHIP_MISMATCH',403,'Conta de pagamentos incompatível com o usuário.')
  return{mode,connected:true,payoutsEnabled:Boolean(account.payouts_enabled),balance:{available:amounts(balance.available),pending:amounts(balance.pending)},schedule:scheduleOf(account),payouts:(payouts.data||[]).map(safePayout),upcoming,platformFeeBps:platformFeeBps(),methods:methodsOf(account.capabilities)}
 }catch(error){
  if(error instanceof ConnectError)throw error
  const temporary=['StripeConnectionError','StripeRateLimitError','StripeAPIError'].includes(error?.type)||error?.statusCode===429||error?.statusCode>=500
  throw new ConnectError(temporary?'STRIPE_ACCOUNT_UNAVAILABLE':'STRIPE_FINANCE_ERROR',temporary?503:502,'Não foi possível consultar o saldo e os repasses agora.')
 }
}
