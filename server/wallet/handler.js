import {authenticateRequest,serverCredentialsConfigured} from '../security/authenticateRequest.js'
import {consumeRateLimit} from '../security/rateLimit.js'
import {buildPass,cleanName,passReady,TIERS} from './pass.js'

const failure=(response,status,code,message)=>response.status(status).json({success:false,code,message})
const languages=['pt-BR','en-US','es-ES']

// GET: diz se a Carteira está ligada. POST {tier,name,language}: devolve o cartão assinado, em base64.
export async function walletHandler(request,response,{authenticate=authenticateRequest}={}){
 if(!['GET','POST'].includes(request.method))return failure(response,405,'METHOD_NOT_ALLOWED','Método não permitido.')
 if(!serverCredentialsConfigured())return failure(response,503,'SERVER_NOT_CONFIGURED','O serviço está indisponível agora.')
 const {user}=await authenticate(request)
 if(!user)return failure(response,401,'UNAUTHORIZED','Sessão inválida. Entre novamente.')
 const ready=passReady()
 if(request.method==='GET')return response.status(200).json({success:true,ready})
 if(!ready)return failure(response,503,'WALLET_NOT_CONFIGURED','A Carteira ainda não está ligada. Tente mais tarde.')
 const limit=consumeRateLimit(`wallet:${user.id}`,{limit:20,windowMs:600_000})
 if(!limit.allowed){response.setHeader('Retry-After',String(limit.retryAfterSeconds));return failure(response,429,'RATE_LIMITED','Muitas tentativas. Aguarde alguns minutos.')}
 let input
 try{input=typeof request.body==='string'?JSON.parse(request.body):request.body||{}}catch{return failure(response,400,'INVALID_PAYLOAD','Os dados enviados são inválidos.')}
 const tier=typeof input.tier==='string'&&Object.hasOwn(TIERS,input.tier)?input.tier:''
 const name=cleanName(input.name)
 if(!tier)return failure(response,400,'INVALID_TIER','Escolha um dos cartões Sphex.')
 if(!name)return failure(response,400,'INVALID_NAME','Use de 2 a 32 letras no nome, sem números.')
 try{
  const pass=await buildPass({tier,name,userId:user.id,language:languages.includes(input.language)?input.language:'pt-BR'})
  return response.status(200).json({success:true,pass:pass.toString('base64')})
 }catch(error){
  console.error('wallet pass failed',error instanceof Error?error.message:'unknown')
  return failure(response,500,'WALLET_PASS_FAILED','Não foi possível criar o cartão agora. Tente de novo.')
 }
}
