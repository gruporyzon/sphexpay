import {getStripe,getStripeMode} from '../stripe/client.js'
export async function saleMethod(sale,options={}){
 const currency=String(sale.currency||'BRL').toUpperCase(),method=String(sale.payment_method||'').toLowerCase()
 if(method==='pix')return currency==='BRL'?'Pix':null
 if(method==='boleto')return currency==='BRL'?'Boleto':null
 if(method==='apple_pay')return'Apple Pay'
 if(method==='bank_transfer'||method==='transfer')return'Transferência'
 if(method!=='card')return null
 const account=sale.metadata?.stripe_account_id,intent=sale.metadata?.payment_intent_id
 if(account&&intent)try{
  if(getStripeMode()==='live'){
   const stripe=options.stripe||getStripe(),pi=await stripe.paymentIntents.retrieve(intent,{expand:['latest_charge']},{stripeAccount:account})
   if(pi.livemode&&pi.latest_charge?.payment_method_details?.card?.wallet?.type==='apple_pay')return'Apple Pay'
  }
 }catch{/* default to the underlying card method, never guess wallet */}
 return'Cartão'
}
export function paymentTitle(status,method){
 if(status!=='approved')return method==='Pix'?'Pix gerado':'Venda pendente'
 return method==='Transferência'?'Venda aprovada por transferência':method?'Venda aprovada no '+method:'Venda aprovada!'
}
