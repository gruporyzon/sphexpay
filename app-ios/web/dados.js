// Dados reais da conta: login, vendas, saldo, repasses, cobranças e avisos.
// Leitura protegida pelo RLS do Supabase (cada vendedor só vê o que é dele); valores sempre em centavos.
import {createClient} from '@supabase/supabase-js'
import {SITE,SUPABASE_KEY,SUPABASE_URL} from './config.js'
import {cofre,cofreEstado,pede} from './nativo.js'

export const sb=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{storage:cofre,storageKey:'sphexpay-app',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}})

// Tudo que vem de fora perde os caracteres de HTML antes de chegar à tela.
export const limpa=s=>String(s??'').replace(/[<>&"'`]/g,'').trim()
const metodo=(s,moeda)=>/apple.?pay/i.test(s)?'apple':/pix/i.test(s)&&moeda==='BRL'?'pix':/bolet/i.test(s)&&moeda==='BRL'?'boleto':/transf|bank.transfer/i.test(s)?'transf':'cartao'
const ESTADO={approved:'pago',pending:'pend',declined:'rec',refunded:'est',chargeback:'est'}
export const venda=r=>({id:String(r.transaction_id),t:+new Date(r.financial_at||r.approved_at||r.occurred_at),p:limpa(r.product_name_snapshot||r.product_name)||'Produto',
 n:limpa(r.customer_display_name||r.customer_name)||'Cliente',nr:String(r.customer_display_name||r.customer_name||''),te:+new Date(r.refunded_at||r.chargeback_at||0)||0,m:metodo(r.payment_method,String(r.currency||'BRL').toUpperCase()),s:ESTADO[r.status]||'pend',c:Number(r.amount_cents)||0,
 liq:r.net_amount_cents==null?Math.max(0,(Number(r.amount_cents)||0)-(Number(r.fee_cents)||0)):Number(r.net_amount_cents)})
const COLUNAS='transaction_id,product_name,product_name_snapshot,customer_name,customer_display_name,payment_method,status,amount_cents,fee_cents,net_amount_cents,currency,occurred_at,approved_at,financial_at,refunded_at,chargeback_at'

export async function vendas(uid,desde){
 const linhas=[]
 for(let de=0;;de+=500){
  const{data,error}=await sb.from('payment_transactions').select(COLUNAS).eq('user_id',uid).eq('currency','BRL').gte('financial_at',new Date(desde).toISOString()).order('financial_at',{ascending:false}).order('transaction_id').range(de,de+499)
  if(error)throw new Error('vendas')
  linhas.push(...data.map(venda))
  if(data.length<500)return linhas
 }
}
export async function total(){const{data,error}=await sb.rpc('dashboard_eligible_revenue');if(error)throw new Error('total');return Number(data)||0}

const autorizado=async(caminho,opcoes)=>{
 const{data:{session}}=await sb.auth.getSession()
 if(!session)throw new Error('Sua sessão expirou. Entre novamente.')
 const{status,dados}=await pede(SITE+caminho,{...opcoes,headers:{Authorization:`Bearer ${session.access_token}`}})
 if(status<200||status>299)throw new Error(limpa(dados?.message)||'Não foi possível falar com o servidor agora.')
 return dados
}
// A Stripe manda só o dia, à meia-noite de Londres. Lido com o fuso do Brasil, cairia na véspera: aqui vale o dia escrito.
const soDia=x=>{const m=/^(\d{4})-(\d\d)-(\d\d)T00:00:00/.exec(x||'');return m?+new Date(+m[1],m[2]-1,+m[3],12):+new Date(x)}
const brl=l=>(l||[]).filter(x=>String(x.currency).toUpperCase()==='BRL').reduce((s,x)=>s+(Number(x.amountCents)||0),0)
export async function financeiro(){
 const f=await autorizado('/api/stripe/connect/status?view=finance')
 return{conectada:!!f.connected,liberada:!!f.payoutsEnabled,teste:f.mode==='test',disp:f.connected?brl(f.balance?.available):0,rec:f.connected?brl(f.balance?.pending):0,agenda:f.schedule||null,vem:(f.upcoming||[]).filter(u=>String(u.currency).toUpperCase()==='BRL').map(u=>({t:soDia(u.availableOn),c:Number(u.amountCents)||0,n:Number(u.count)||1})),metodos:f.methods||null,
  repasses:(f.payouts||[]).filter(p=>String(p.currency).toUpperCase()==='BRL').map(p=>({id:p.id,c:Number(p.amountCents)||0,s:p.status,t:+new Date(p.createdAt||p.arrivalDate||0),chega:p.arrivalDate?soDia(p.arrivalDate):0,banco:limpa(p.destination?.bankName),fim:limpa(p.destination?.last4)}))}
}
export const cobra=c=>autorizado('/api/stripe/connect/status?action=charge',{method:'POST',body:c})
export async function avisos(uid){
 const{data,error}=await sb.from('user_notifications').select('id,kind,title,description,created_at').eq('user_id',uid).is('archived_at',null).order('created_at',{ascending:false}).limit(40)
 if(error)throw new Error('avisos')
 return data.map(aviso)
}
const FIG={sale:'pix',payment:'cartao',subscription:'cartao',withdrawal:'sacar',achievement:'premio',goal:'alvo',security:'escudo',system:'info'}
export const aviso=r=>({id:r.id,i:FIG[r.kind]||'sino',t:limpa(r.title),d:limpa(r.description),h:+new Date(r.created_at)})
export async function aparelhos(){
 const{data,error}=await sb.rpc('my_sessions');if(error)throw new Error('aparelhos')
 return(data||[]).map(r=>{const u=String(r.user_agent||'');return{atual:r.current===true,t:+new Date(r.last_seen_at||r.created_at),n:/iPhone|iPad|CFNetwork/.test(u)?'iPhone':/Android/.test(u)?'Android':/Windows/.test(u)?'Windows':/Mac OS X|Macintosh/.test(u)?'Mac':'Outro aparelho'}})
}
export function aoVivo(uid,{venda:v,aviso:a}){
 const f=`user_id=eq.${uid}`,c=sb.channel('app-'+uid)
 c.on('postgres_changes',{event:'INSERT',schema:'public',table:'payment_transactions',filter:f},p=>{if(p.new.currency==='BRL')v(venda(p.new))})
 c.on('postgres_changes',{event:'UPDATE',schema:'public',table:'payment_transactions',filter:f},p=>{if(p.new.currency==='BRL')v(venda(p.new))})
 c.on('postgres_changes',{event:'INSERT',schema:'public',table:'user_notifications',filter:f},p=>a(aviso(p.new)))
 c.subscribe();return()=>{sb.removeChannel(c)}
}
// Guarda o endereço deste iPhone para os avisos com o app fechado.
export const guardaAparelho=(token,ambiente)=>sb.rpc('register_ios_device',{p_token:token,p_environment:ambiente}).then(r=>!r.error,()=>false)
export const guardaToque=(token,toque,alta)=>sb.rpc('set_ios_sound',{p_token:token,p_sound:toque,p_high_cents:alta}).then(()=>{},()=>{})
export const guardaFoco=(token,de,ate)=>sb.rpc('set_ios_quiet',{p_token:token,p_from:de,p_to:ate}).then(()=>{},()=>{})
// Todas as compras de um cliente, pelo nome como veio na venda.
export async function comprasDe(uid,nome){
 const pede1=c=>sb.from('payment_transactions').select(COLUNAS).eq('user_id',uid).eq('currency','BRL').eq(c,nome).order('financial_at',{ascending:false}).limit(200)
 const r=await Promise.all([pede1('customer_name'),pede1('customer_display_name')]);if(r.some(x=>x.error))throw new Error('cliente')
 return[...new Map(r.flatMap(x=>x.data||[]).map(venda).map(v=>[v.id,v])).values()]
}
export const soltaAparelho=token=>sb.rpc('unregister_ios_device',{p_token:token}).then(()=>{},()=>{})

export const erroLogin=e=>{const m=String(e?.message||'').toLowerCase(),c=String(e?.code||'')
 if(m.includes('invalid login')||c==='invalid_credentials')return'E-mail ou senha incorretos.'
 if(m.includes('not confirmed'))return'Confirme seu e-mail antes de entrar.'
 if(m.includes('banned'))return'Esta conta está indisponível.'
 if(m.includes('rate')||m.includes('too many'))return'Muitas tentativas. Aguarde alguns minutos.'
 if(m.includes('totp')||m.includes('invalid code')||c.startsWith('mfa'))return'Código incorreto. Confira no app autenticador.'
 if(c==='otp_expired'||m.includes('token has expired')||m.includes('otp'))return'Código incorreto ou vencido. Confira ou peça outro.'
 if(m.includes('already registered'))return'Já existe uma conta com este e-mail.'
 if(m.includes('weak')||m.includes('password should'))return'Use uma senha mais forte.'
 if(m.includes('different from the old')||c==='same_password')return'A nova senha precisa ser diferente da atual.'
 if(m.includes('invalid email')||c==='email_address_invalid')return'Confira o e-mail digitado.'
 if(m.includes('fetch')||m.includes('network')||m.includes('load failed'))return'Sem conexão. Verifique sua internet.'
 const x=limpa(c||cofreEstado.erro||e?.message).slice(0,40);return'Não deu certo agora. Tente de novo.'+(x?` (${x})`:'')}
export async function pedeCodigo(){const{data,error}=await sb.auth.mfa.getAuthenticatorAssuranceLevel();if(error)throw error;return data?.nextLevel==='aal2'&&data.currentLevel!=='aal2'}
export async function confereCodigo(code){
 const{data,error}=await sb.auth.mfa.listFactors();if(error)throw error
 const f=data.totp.find(x=>x.status==='verified');if(!f)throw new Error('mfa')
 const r=await sb.auth.mfa.challengeAndVerify({factorId:f.id,code});if(r.error)throw r.error
}
// Entrada, conta nova e senha nova por código no e-mail.
export async function mandaCodigo(tipo,{email,senha,nome,fone}){
 const a=sb.auth
 const{error}=tipo==='criar'?await a.signUp({email,password:senha,options:{data:{full_name:nome,phone:fone,onboarding_complete:false},emailRedirectTo:SITE+'/auth/callback'}})
  :tipo==='senha'?await a.resetPasswordForEmail(email,{redirectTo:SITE+'/nova-senha'})
  :await a.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:SITE+'/auth/callback'}})
 // não revela se o e-mail tem conta: a tela do código aparece do mesmo jeito
 if(error&&!/signups not allowed|otp_disabled|user not found/i.test(error.message+' '+error.code))throw error
}
export async function mandaDeNovo(tipo,d){if(tipo!=='criar')return mandaCodigo(tipo,d);const{error}=await sb.auth.resend({type:'signup',email:d.email,options:{emailRedirectTo:SITE+'/auth/callback'}});if(error)throw error}
export async function usaCodigo(tipo,email,token){const{error}=await sb.auth.verifyOtp({email,token,type:{criar:'signup',senha:'recovery'}[tipo]||'email'});if(error)throw error}
export async function trocaSenha(password){const{error}=await sb.auth.updateUser({password});if(error)throw error}
export const forca=s=>[s.length>=8,/[A-Z]/.test(s),/[a-z]/.test(s),/\d/.test(s),/[^A-Za-z0-9]/.test(s)].filter(Boolean).length
// Aceite dos termos: fica no registro de segurança do banco, com a data do servidor. Cada conta só lê o próprio.
export async function aceitou(versao){const{data,error}=await sb.from('security_audit_log').select('id').eq('event_type','legal_accepted').contains('metadata',{versao}).limit(1);if(error)throw error;return data.length>0}
export async function registraAceite(versao){const{error}=await sb.rpc('record_security_event',{p_event_type:'legal_accepted',p_metadata:{versao,documentos:['termos','privacidade','cookies'],origem:'app-ios'}});if(error)throw error}
// Ao abrir: 'login' só quando não há sessão mesmo. Sem internet, a sessão continua guardada e dá para tentar de novo.
export async function retoma(){
 const guardada=await cofre.getItem('sphexpay-app')
 if(!guardada)return{estado:'login'}
 // com o acesso vencido e sem internet, a biblioteca insiste por 30 s: a tela não espera tanto
 const{data:{session},error}=await Promise.race([sb.auth.getSession(),new Promise(ok=>setTimeout(()=>ok({data:{session:null},error:{name:'AuthRetryableFetchError'}}),7000))])
 if(!session)return{estado:error&&(error.name==='AuthRetryableFetchError'||!error.status)&&await cofre.getItem('sphexpay-app')?'fora':'login'}
 try{return await pedeCodigo()?{estado:'login'}:{estado:'ok',user:session.user}}catch{return{estado:'fora'}}
}
// Cartões (só a arte) guardados na conta: aparecem em qualquer iPhone em que ela entrar.
export async function cartoesLe(uid){const{data,error}=await sb.from('app_wallet_cards').select('cards').eq('user_id',uid).maybeSingle();if(error)throw error;return data?data.cards:null}
export async function cartoesGrava(uid,cards){const{error}=await sb.from('app_wallet_cards').upsert({user_id:uid,cards,updated_at:new Date().toISOString()},{onConflict:'user_id'});if(error)throw error}
// Vendas pagas de um ano inteiro, só com o que a retrospectiva usa.
export async function vendasAno(uid,ano){
 const l=[]
 for(let de=0;;de+=1000){
  const{data,error}=await sb.from('payment_transactions').select('transaction_id,product_name,product_name_snapshot,payment_method,amount_cents,currency,financial_at').eq('user_id',uid).eq('currency','BRL').eq('status','approved').gte('financial_at',new Date(ano,0,1).toISOString()).lt('financial_at',new Date(ano+1,0,1).toISOString()).order('financial_at').order('transaction_id').range(de,de+999)
  if(error)throw new Error('ano')
  l.push(...data.map(r=>venda({...r,status:'approved'})).map(v=>({t:v.t,c:v.c,p:v.p,m:v.m})))
  if(data.length<1000)return l
 }
}
// Recuperar vendas: cobranças do vendedor e compras que não terminaram (só contas em produção, como nos relatórios).
const cobranca=r=>({id:String(r.id),n:limpa(r.customer_name)||'Cliente',e:String(r.customer_email||'').trim(),p:limpa(r.description),c:Number(r.amount_cents)||0,s:r.status,ate:String(r.due_date||''),url:/^https:\/\//.test(r.hosted_url||'')?r.hosted_url:'',t:+new Date(r.created_at),pago:r.paid_at?+new Date(r.paid_at):0})
const COB='id,customer_name,customer_email,description,amount_cents,status,due_date,hosted_url,created_at,paid_at'
export async function paradas(uid){
 const[c,a]=await Promise.all([sb.from('custom_charges').select(COB).eq('seller_id',uid).eq('stripe_mode','live').in('status',['open','paid']).order('created_at',{ascending:false}).limit(300),sb.rpc('my_abandoned_checkouts')])
 if(c.error||a.error)throw new Error('paradas')
 return{c:(c.data||[]).map(cobranca),a:(a.data||[]).filter(r=>r.currency==='BRL').map(r=>({id:String(r.id),n:limpa(r.buyer_name)||'Cliente',e:String(r.buyer_email||'').trim(),pid:/^[\da-f-]{36}$/i.test(r.product_id||'')?r.product_id:'',p:limpa(r.product_name)||'Produto',c:Number(r.amount_cents)||0,s:r.status,t:+new Date(r.created_at)}))}
}
// Excluir a conta: o servidor decide o que apaga e o que a lei manda guardar.
export const contaInfo=()=>autorizado('/api/account/delete')
export const excluiConta=()=>autorizado('/api/account/delete',{method:'POST',body:{confirm:'EXCLUIR'}})
export async function cobrancaPaga(id){const{data,error}=await sb.from('custom_charges').select('status').eq('id',id).maybeSingle();if(error)throw error;return data?.status==='paid'}
// Cotação do dia (ExchangeRate-API, gratuita, sem chave). Devolve quantos reais vale 1 euro e 1 dólar, ou null.
export async function cambio(){try{const{status,dados}=await pede('https://open.er-api.com/v6/latest/BRL'),e=1/Number(dados?.rates?.EUR),u=1/Number(dados?.rates?.USD);return status===200&&e>1&&e<50&&u>1&&u<50?{EUR:e,USD:u,em:Date.now()}:null}catch{return null}}
// O servidor já manda as mensagens do dia para o iPhone? Se sim, o app não programa as dele, para não chegar em dobro.
export async function servidorAvisa(){try{const{status,dados}=await pede(SITE+'/api/push/health');return status===200&&dados?.iosConfigured===true}catch{return false}}
// Produtos cadastrados no site: são eles que vendem na apresentação.
export async function produtos(uid){const{data,error}=await sb.from('products').select('id,name,price_cents,currency,active,archived_at,deleted_at').eq('seller_id',uid).order('updated_at',{ascending:false}).limit(30);if(error)throw error;return(data||[]).filter(p=>p.active!==false&&!p.archived_at&&!p.deleted_at&&Number(p.price_cents)>0).map(p=>({id:String(p.id),name:limpa(p.name),cents:Number(p.price_cents),currency:p.currency||'BRL'}))}

export const prefResumo=async uid=>{const {data,error}=await sb.from('revenue_reminder_settings').select('enabled').eq('user_id',uid).maybeSingle();return error?null:data?.enabled??null}
export const salvaResumo=async(uid,enabled)=>{const {error}=await sb.from('revenue_reminder_settings').upsert({user_id:uid,enabled,updated_at:new Date().toISOString()},{onConflict:'user_id'});if(error)throw error}
// Cartões Sphex na Carteira da Apple: o servidor assina o passe com o nome e a categoria escolhidos.
export const carteiraPronta=async()=>(await autorizado('/api/wallet/pass')).ready===true
export const carteiraPasse=async o=>{const p=(await autorizado('/api/wallet/pass',{method:'POST',body:o})).pass;if(typeof p!=='string'||p.length<100)throw new Error('Não foi possível criar o cartão agora. Tente de novo.');return p}
