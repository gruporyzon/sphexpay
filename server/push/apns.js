// APNs production delivery: seller-owned registered devices only. Never send presentation data.
import {createHash,createPrivateKey,sign} from 'node:crypto'
import {connect} from 'node:http2'
const TOPIC='br.com.sphexpay.app'
const hash=s=>createHash('sha256').update(s).digest('hex')
let cached
export function apnsConfiguration(){
 const kid=process.env.APNS_KEY_ID?.trim(),team=process.env.APNS_TEAM_ID?.trim()
 try{
  if(!/^[A-Z0-9]{10}$/.test(kid||'')||!/^[A-Z0-9]{10}$/.test(team||''))return null
  const key=createPrivateKey((process.env.APNS_PRIVATE_KEY||'').replace(/\\n/g,'\n'))
  if(key.asymmetricKeyType!=='ec'||key.asymmetricKeyDetails?.namedCurve!=='prime256v1')return null
  return{kid,team,key}
 }catch{return null}
}
function jwt(cfg){
 const now=Math.floor(Date.now()/1000)
 if(cached?.kid===cfg.kid&&cached?.team===cfg.team&&now-cached.at<2700)return cached.jwt
 const part=o=>Buffer.from(JSON.stringify(o)).toString('base64url')
 const msg=part({alg:'ES256',kid:cfg.kid})+'.'+part({iss:cfg.team,iat:now})
 const token=msg+'.'+sign('sha256',Buffer.from(msg),{key:cfg.key,dsaEncoding:'ieee-p1363'}).toString('base64url')
 cached={kid:cfg.kid,team:cfg.team,at:now,jwt:token};return token
}
// Toque escolhido no app para este aparelho. Sem escolha (versões antigas), fica o som padrão do iPhone.
const SOUNDS=new Set(['sphex','gaviao','cofre','moeda','cristal','black'])
export function saleSound(device,sale){
 if(!sale||!SOUNDS.has(device?.sale_sound))return'default'
 const limit=Number(device.high_sale_cents),amount=Number(sale.amountCents)
 // O limite é em reais: venda em outra moeda usa sempre a versão comum.
 const high=String(sale.currency||'').toUpperCase()==='BRL'&&Number.isSafeInteger(limit)&&limit>0&&amount>=limit
 return device.sale_sound+(high?'-alta':'')+'.caf'
}
// Modo foco do aparelho, em horas UTC: a venda chega do mesmo jeito, só que sem som.
export function isQuiet(device,now=new Date()){
 const from=device?.quiet_from_utc,to=device?.quiet_to_utc
 if(!Number.isInteger(from)||!Number.isInteger(to)||from===to)return false
 const hour=now.getUTCHours()
 return from<to?hour>=from&&hour<to:hour>=from||hour<to
}
export async function deliverApns(device,message,cfg){
 const host=device.environment==='sandbox'||device.environment==='development'?'https://api.sandbox.push.apple.com':'https://api.push.apple.com'
 return new Promise(resolve=>{
  let session,req,status=0,done=false
  const finish=()=>{if(done)return;done=true;clearTimeout(timer);try{req?.close();session?.destroy()}catch{}resolve(status)}
  const timer=setTimeout(finish,4500)
  try{
   session=connect(host);session.on('error',finish)
   req=session.request({':method':'POST',':path':'/3/device/'+device.token,authorization:'bearer '+jwt(cfg),'apns-topic':TOPIC,'apns-push-type':'alert','apns-priority':'10','apns-collapse-id':hash(message.eventId),'apns-expiration':String(Math.floor(Date.now()/1000)+3600),'content-type':'application/json'})
   req.on('response',headers=>{status=Number(headers[':status'])||0})
   req.on('error',finish);req.on('end',finish);req.on('data',()=>{})
   req.end(JSON.stringify({aps:{alert:{title:message.title,body:message.body},...(message.quiet?{'interruption-level':'passive'}:{sound:message.sound||'default'})},eventId:message.eventId,kind:message.kind||'sale'}))
  }catch{finish()}
 })
}
export async function sendIosToUser({client,userId,eventId,title,body,kind,sale,deliver=deliverApns,config=apnsConfiguration()}){
 if(!config)return{sent:0,skipped:true}
 const {data:devices,error}=await client.from('ios_push_devices').select('*').eq('user_id',userId)
 if(error)throw new Error('IOS_DEVICE_QUERY_FAILED')
 const results=await Promise.allSettled((devices||[]).filter(x=>/^[a-f0-9]{32,256}$/i.test(x.token)).map(async device=>{
  const token_hash=hash(device.token),record={user_id:userId,token_hash,event_id:eventId}
  const {error:claim}=await client.from('ios_push_delivery_log').insert(record)
  if(claim){if(claim.code==='23505')return false;throw new Error('IOS_DELIVERY_LOG_FAILED')}
  let status=0
  try{status=await deliver(device,{eventId,title,body,kind,sound:saleSound(device,sale),quiet:isQuiet(device)},config)}catch{}
  if(status===200){await client.from('ios_push_delivery_log').update({status:'delivered'}).match(record);return true}
  // Allow a future retry after temporary errors; never delete a device on an auth/config failure.
  await client.from('ios_push_delivery_log').delete().match(record)
  if(status===410)await client.from('ios_push_devices').delete().eq('user_id',userId).eq('token',device.token).eq('last_seen_at',device.last_seen_at)
  return false
 }))
 return{sent:results.filter(x=>x.status==='fulfilled'&&x.value===true).length,failed:results.filter(x=>x.status==='rejected').length}
}
