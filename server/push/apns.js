import http2 from 'node:http2'
import { createHash,createPrivateKey,sign } from 'node:crypto'

// Avisos do app do iPhone (APNs). Sem APNS_KEY_P8 e APNS_KEY_ID nas variáveis da Vercel, não faz nada.
const TEAM='22V5BQSQMQ',TOPIC='br.com.sphexpay.app'
const HOST={production:'https://api.push.apple.com',sandbox:'https://api.sandbox.push.apple.com'}
const b64=value=>Buffer.from(value).toString('base64url')
let cached={token:'',at:0,id:''}

export const apnsConfigured=()=>Boolean(process.env.APNS_KEY_P8?.trim()&&process.env.APNS_KEY_ID?.trim())
export function apnsToken(now=Date.now()){
 const id=process.env.APNS_KEY_ID.trim()
 if(cached.token&&cached.id===id&&now-cached.at<45*60_000)return cached.token
 const key=createPrivateKey(process.env.APNS_KEY_P8.trim().replace(/\\n/g,'\n'))
 const unsigned=`${b64(JSON.stringify({alg:'ES256',kid:id}))}.${b64(JSON.stringify({iss:TEAM,iat:Math.floor(now/1000)}))}`
 cached={token:`${unsigned}.${sign('sha256',Buffer.from(unsigned),{key,dsaEncoding:'ieee-p1363'}).toString('base64url')}`,at:now,id}
 return cached.token
}

const post=(session,token,headers,body)=>new Promise((resolve,reject)=>{
 const request=session.request({':method':'POST',':path':`/3/device/${token}`,...headers})
 let status=0,text=''
 request.setEncoding('utf8');request.setTimeout(8000,()=>request.close(http2.constants.NGHTTP2_CANCEL))
 request.on('response',value=>{status=Number(value[':status'])});request.on('data',chunk=>{text+=chunk})
 request.on('error',reject);request.on('close',()=>{let reason='';try{reason=JSON.parse(text).reason||''}catch{/* resposta vazia quando deu certo */}resolve({status,reason})})
 request.end(body)
})
async function deliver(environment,tokens,headers,body){
 const session=http2.connect(HOST[environment])
 session.on('error',()=>undefined)
 try{return await Promise.all(tokens.map(token=>post(session,token,headers,body).catch(()=>({status:0,reason:''}))))}
 finally{session.close()}
}

// Nunca lança: uma falha no aviso do iPhone não pode atrapalhar os outros avisos nem a venda.
export async function sendApnsToUser({client,userId,eventId,title,body,route,deliverer=deliver}){
 if(!apnsConfigured())return{sent:0}
 try{
  const {data:devices,error}=await client.from('ios_push_devices').select('token,environment').eq('user_id',userId)
  if(error||!devices?.length)return{sent:0}
  const payload=JSON.stringify({aps:{alert:{title,body},sound:'default','thread-id':'vendas'},route})
  const headers={authorization:`bearer ${apnsToken()}`,'apns-topic':TOPIC,'apns-push-type':'alert','apns-priority':'10','apns-collapse-id':createHash('sha256').update(eventId).digest('hex').slice(0,60)}
  let sent=0
  for(const environment of ['production','sandbox']){
   const tokens=devices.filter(device=>device.environment===environment).map(device=>device.token)
   if(!tokens.length)continue
   const results=await deliverer(environment,tokens,headers,payload)
   const dead=tokens.filter((_,index)=>results[index].status===410||['BadDeviceToken','Unregistered'].includes(results[index].reason))
   sent+=results.filter(result=>result.status===200).length
   if(dead.length)await client.from('ios_push_devices').delete().in('token',dead)
  }
  return{sent}
 }catch{return{sent:0}}
}
