import {randomBytes} from 'node:crypto'
import {authenticateRequest,serverCredentialsConfigured} from '../security/authenticateRequest.js'
import {clientIp} from '../security/clientIp.js'
import {consumeRateLimit} from '../security/rateLimit.js'
import {recordSecurityEvent} from '../security/auditLog.js'
import {getStripe,getStripeMode} from '../stripe/client.js'
import {voidCustomCharge} from '../stripe/charges.js'

const failure=(response,status,code,message)=>response.status(status).json({success:false,code,message})
const RECENTE=15*60
const ATIVAS=new Set(['active','trialing','past_due','unpaid'])
const parte=token=>{try{return JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString('utf8'))}catch{return{}}}

/** Só vale para quem acabou de confirmar que é o dono: senha ou código há menos de 15 minutos. O token já foi validado antes. */
export function confirmouAgora(token,user,agora=Date.now()/1e3){
 const p=parte(token),l=Array.isArray(p.amr)?p.amr:[],quando=Math.max(0,...l.filter(a=>['password','otp','totp'].includes(a?.method)).map(a=>Number(a.timestamp)||0))
 if(agora-quando>RECENTE)return false
 return !(user.factors||[]).some(f=>f.status==='verified')||p.aal==='aal2'
}

// Assinatura criada pelo SphexPay continuaria cobrando o comprador de uma conta que não existe mais.
async function assinaturasAtivas(database,userId,stripe,mode){
 const {data,error}=await database.from('stripe_checkout_orders').select('stripe_account_id,subscription_id').eq('seller_id',userId).not('subscription_id','is',null).limit(1000)
 if(error)throw new Error('orders')
 if(!data?.length)return 0
 const {data:contas,error:falha}=await database.from('stripe_connected_accounts').select('stripe_account_id').eq('user_id',userId).eq('stripe_mode',mode)
 if(falha)throw new Error('accounts')
 let total=0
 for(const conta of (contas||[]).map(c=>c.stripe_account_id)){
  const nossas=new Set(data.filter(o=>o.stripe_account_id===conta).map(o=>o.subscription_id));if(!nossas.size)continue
  try{for await(const s of stripe.subscriptions.list({status:'all',limit:100},{stripeAccount:conta}))if(nossas.has(s.id)&&ATIVAS.has(s.status)&&!s.cancel_at_period_end)total++}
  // o vendedor já desligou a conta Stripe do SphexPay: não há mais o que cobrar por aqui
  catch(e){if(e?.type!=='StripePermissionError'&&e?.code!=='account_invalid')throw e}
 }
 return total
}
async function anulaCobrancas(database,user,stripe){
 const {data}=await database.from('custom_charges').select('id').eq('seller_id',user.id).eq('status','open').limit(100)
 for(const c of data||[])try{await voidCustomCharge(database,user,{chargeId:c.id},stripe)}catch{/* segue: o link só paga o próprio vendedor */}
}
async function apagaArquivos(database,userId){
 for(const balde of ['kyc-documents','avatars','social-media']){
  const pilha=[userId],nomes=[]
  while(pilha.length&&nomes.length<2000){const pasta=pilha.pop(),{data,error}=await database.storage.from(balde).list(pasta,{limit:1000});if(error)break;for(const i of data||[])(i.id?nomes:pilha).push(`${pasta}/${i.name}`)}
  for(let i=0;i<nomes.length;i+=100){const {error}=await database.storage.from(balde).remove(nomes.slice(i,i+100));if(error)throw new Error('storage')}
 }
}

// GET: diz o que acontece com esta conta. POST {confirm:'EXCLUIR'}: exclui. Repetir depois de uma falha é seguro.
export async function accountHandler(request,response,{authenticate=authenticateRequest,stripe=getStripe,mode=getStripeMode}={}){
 if(!['GET','POST'].includes(request.method))return failure(response,405,'METHOD_NOT_ALLOWED','Método não permitido.')
 if(!serverCredentialsConfigured())return failure(response,503,'SERVER_NOT_CONFIGURED','O serviço está indisponível agora.')
 const {user,client:database,token}=await authenticate(request)
 if(!user)return failure(response,401,'UNAUTHORIZED','Sessão inválida. Entre novamente.')
 const limit=consumeRateLimit(`account-delete:${user.id}`,{limit:20,windowMs:3_600_000})
 if(!limit.allowed){response.setHeader('Retry-After',String(limit.retryAfterSeconds));return failure(response,429,'RATE_LIMITED','Muitas tentativas. Aguarde alguns minutos.')}
 if(user.app_metadata?.role==='admin')return failure(response,409,'ADMIN_ACCOUNT','Esta é a conta que administra o SphexPay e não pode ser excluída pelo app.')
 try{
  const ativas=await assinaturasAtivas(database,user.id,stripe(),mode())
  if(request.method==='GET'){
   const {data,error}=await database.rpc('account_has_records',{p_user:user.id});if(error)throw new Error('records')
   return response.status(200).json({success:true,hasRecords:data===true,activeSubscriptions:ativas})
  }
  let input
  try{input=typeof request.body==='string'?JSON.parse(request.body):request.body||{}}catch{return failure(response,400,'INVALID_PAYLOAD','Os dados enviados são inválidos.')}
  if(input.confirm!=='EXCLUIR')return failure(response,400,'CONFIRMATION_REQUIRED','Confirme a exclusão da conta.')
  if(!confirmouAgora(token,user))return failure(response,403,'RECENT_LOGIN_REQUIRED','Confirme que é você com o código enviado por e-mail.')
  if(ativas)return failure(response,409,'ACTIVE_SUBSCRIPTIONS',ativas===1?'Você tem 1 assinatura ativa. Cancele no site antes, para o seu cliente não continuar pagando.':`Você tem ${ativas} assinaturas ativas. Cancele no site antes, para os seus clientes não continuarem pagando.`)
  await anulaCobrancas(database,user,stripe())
  await apagaArquivos(database,user.id)
  const {data,error}=await database.rpc('close_account',{p_user:user.id});if(error||typeof data?.kept!=='boolean')throw new Error('close')
  if(data.kept){
   const vazio=Object.fromEntries(Object.keys(user.user_metadata||{}).map(k=>[k,null]))
   const r=await database.auth.admin.updateUserById(user.id,{email:`excluida-${user.id}@sphexpay.com.br`,email_confirm:true,password:randomBytes(32).toString('base64url'),user_metadata:vazio,ban_duration:'876000h'})
   if(r.error)throw new Error('auth')
  }else{const r=await database.auth.admin.deleteUser(user.id);if(r.error)throw new Error('auth')}
  await database.from('account_closures').update({completed_at:new Date().toISOString()}).eq('user_id',user.id)
  await recordSecurityEvent(database,{eventType:'account_deleted',actorId:data.kept?user.id:null,ip:clientIp(request),metadata:{kept:data.kept}})
  return response.status(200).json({success:true,kept:data.kept})
 }catch(error){
  console.error('account deletion failed',error instanceof Error?error.message:'unknown')
  return failure(response,500,'ACCOUNT_DELETE_FAILED','Não foi possível concluir agora. Tente de novo em alguns minutos.')
 }
}
