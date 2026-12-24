import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {afterEach,beforeAll,beforeEach,describe,expect,it,vi} from 'vitest'
// @ts-expect-error Server-only module.
const {buildPass,cleanName,engravedName,passJson,passReady,PASS_TYPE_ID}=await import('../../server/wallet/pass.js')
// @ts-expect-error Server-only module.
const {walletHandler}=await import('../../server/wallet/handler.js')
// @ts-expect-error Server-only module.
const {resetRateLimitState}=await import('../../server/security/rateLimit.js')

const dir=mkdtempSync(join(tmpdir(),'passe-')),f=(n:string)=>join(dir,n),ssl=(...a:string[])=>execFileSync('openssl',a,{stdio:'pipe'})
let signer=''
beforeAll(()=>{
 // autoridade fictícia, só para o teste
 ssl('req','-x509','-newkey','rsa:2048','-nodes','-keyout',f('ca.key'),'-out',f('ca.pem'),'-subj','/CN=Intermediario Teste','-days','30')
 ssl('req','-new','-newkey','rsa:2048','-nodes','-keyout',f('p.key'),'-out',f('p.csr'),'-subj',`/UID=${PASS_TYPE_ID}/CN=Passe Teste`)
 ssl('x509','-req','-in',f('p.csr'),'-CA',f('ca.pem'),'-CAkey',f('ca.key'),'-CAcreateserial','-out',f('p.pem'),'-days','20')
 signer=Buffer.from(['p.key','p.pem','ca.pem'].map(n=>readFileSync(f(n),'utf8')).join('\n')).toString('base64')
},60_000)
beforeEach(()=>{resetRateLimitState();vi.stubEnv('SUPABASE_URL','https://exemplo.supabase.co');vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','x');vi.stubEnv('APPLE_PASS_SIGNER',signer)})
afterEach(()=>vi.unstubAllEnvs())

const call=async(request:object,user:object|null={id:'u1'})=>{
 const out={status:0,body:{} as Record<string,unknown>,headers:{} as Record<string,string>}
 const response={status(s:number){out.status=s;return response},json(b:Record<string,unknown>){out.body=b;return response},setHeader(k:string,v:string){out.headers[k]=v}}
 await walletHandler(request,response,{authenticate:async()=>({user})});return out
}
const unzip=(data:Buffer)=>{writeFileSync(f('c.pkpass'),data);const o=mkdtempSync(join(dir,'x-'));execFileSync('python3',['-m','zipfile','-e',f('c.pkpass'),o]);return o}

describe('cartão Sphex para a Carteira da Apple',()=>{
 it('gera um arquivo íntegro, com o resumo certo de cada item e assinatura válida',async()=>{
  const o=unzip(await buildPass({tier:'black',name:'Loja Exemplo',userId:'u1'}))
  const manifest=JSON.parse(readFileSync(join(o,'manifest.json'),'utf8')) as Record<string,string>
  expect(Object.keys(manifest)).toEqual(expect.arrayContaining(['pass.json','icon.png','icon@2x.png','artwork@3x.png','primaryLogo@3x.png']))
  for(const[name,hash]of Object.entries(manifest))expect(createHash('sha1').update(readFileSync(join(o,name))).digest('hex')).toBe(hash)
  expect(()=>ssl('cms','-verify','-binary','-inform','DER','-in',join(o,'signature'),'-content',join(o,'manifest.json'),'-CAfile',f('ca.pem'),'-purpose','any','-out',f('saida'))).not.toThrow()
 })
 it('não duplica o cartão da mesma pessoa e separa contas e categorias',()=>{
  const serial=(userId:string,tier:string,name='Ana')=>passJson({userId,tier,name}).serialNumber
  expect(serial('u1','gold')).toBe(serial('u1','gold','Outro nome'));expect(serial('u1','gold')).not.toBe(serial('u2','gold'));expect(serial('u1','gold')).not.toBe(serial('u1','red'))
  expect(serial('u1','gold')).not.toContain('u1')
 })
 it('mostra um cartão limpo: sem código por cima e com o nome gravado sem invadir a arte',()=>{
  const pass=passJson({userId:'u1',tier:'gold',name:'Ana'});expect(pass.barcodes).toBeUndefined();expect(pass.posterGeneric.backFields[0].value).toBe('Ana');expect(pass.generic.primaryFields[0].value).toBe('Ana')
  const font=JSON.parse(readFileSync('server/wallet/assets/letras.json','utf8'))['3']
  expect(engravedName('José da Conceição',3,font)).toBe('JOSÉ DA CONCEIÇÃO');expect(engravedName('Maria da Conceição Albuquerque Sá',3,font)).toBe('MARIA SÁ');expect(engravedName('Иван Петров',3,font)).toBe('')
 })
 it('recusa número no nome e aceita acentos',()=>{
  expect(cleanName('  José   da Conceição ')).toBe('José da Conceição');expect(cleanName('4111 1111 1111 1111')).toBe('');expect(cleanName('A')).toBe('');expect(cleanName('x'.repeat(33))).toBe('');expect(cleanName(null)).toBe('')
 })
 it('só funciona com a chave certa configurada',async()=>{
  expect(passReady()).toBe(true);expect(passReady(new Date(Date.now()+40*864e5))).toBe(false)
  vi.stubEnv('APPLE_PASS_SIGNER','lixo');expect(passReady()).toBe(false);expect((await call({method:'GET'})).body.ready).toBe(false);expect((await call({method:'POST',body:{tier:'black',name:'Ana'}})).status).toBe(503)
 })
 it('exige sessão, valida a entrada e limita as tentativas',async()=>{
  expect((await call({method:'GET'},null)).status).toBe(401);expect((await call({method:'DELETE'})).status).toBe(405)
  expect((await call({method:'POST',body:{tier:'__proto__',name:'Ana'}})).status).toBe(400);expect((await call({method:'POST',body:'{'})).status).toBe(400);expect((await call({method:'POST',body:{tier:'red',name:'12'}})).status).toBe(400)
  const ok=await call({method:'POST',body:{tier:'red',name:'Ana'}});expect(ok.status).toBe(200);expect(Buffer.from(String(ok.body.pass),'base64').subarray(0,2).toString()).toBe('PK')
  let last=ok;for(let i=0;i<22;i++)last=await call({method:'POST',body:{tier:'red',name:'Ana'}});expect(last.status).toBe(429);expect(last.headers['Retry-After']).toBeTruthy()
 })
})
