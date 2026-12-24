import {afterEach,describe,expect,it,vi} from 'vitest'
// @ts-expect-error Server-only module.
const {sendIosToUser,apnsConfiguration,saleSound,isQuiet}=await import('../../server/push/apns.js')
// @ts-expect-error Server-only module.
const {buildIosSummary}=await import('../../server/push/ios-summary.js')
afterEach(()=>vi.unstubAllEnvs())
describe('APNs: delivery restricted to registered seller devices',()=>{
 it('does nothing without Apple credentials',async()=>{
  vi.stubEnv('APNS_PRIVATE_KEY','');expect(apnsConfiguration()).toBeNull()
  const client={from:vi.fn()}
  expect(await sendIosToUser({client,userId:'a',eventId:'sale:1',title:'Venda',body:'Valor'})).toEqual({sent:0,skipped:true})
  expect(client.from).not.toHaveBeenCalled()
 })
 it('sends once per valid device and scopes all reads by seller',async()=>{
  const delivered=vi.fn(async()=>200),eq=vi.fn(async()=>({data:[{token:'a'.repeat(64),environment:'production'},{token:'bad',environment:'production'}],error:null}))
  let claimed=false
  const update=vi.fn(()=>({match:vi.fn(async()=>({error:null}))}))
  const client={from:(table:string)=>table==='ios_push_devices'?{select:()=>({eq})}:{insert:async()=>{if(claimed)return{error:{code:'23505'}};claimed=true;return{error:null}},update}}
  const args={client,userId:'seller',eventId:'sale:1',title:'Venda aprovada no Pix',body:'Valor: R$ 10,00',config:{},deliver:delivered}
  expect(await sendIosToUser(args)).toMatchObject({sent:1});expect(await sendIosToUser(args)).toMatchObject({sent:0});expect(eq).toHaveBeenCalledWith('user_id','seller')
  expect(delivered).toHaveBeenCalledTimes(1)
 })
})
describe('modo foco',()=>{
 const as=(h:number)=>new Date(Date.UTC(2026,11,24,h,30))
 it('vale da hora de início até a de fim, também quando passa da meia-noite',()=>{
  const noite={quiet_from_utc:1,quiet_to_utc:10},vira={quiet_from_utc:22,quiet_to_utc:6}
  expect([0,1,9,10].map(h=>isQuiet(noite,as(h)))).toEqual([false,true,true,false])
  expect([21,22,0,5,6].map(h=>isQuiet(vira,as(h)))).toEqual([false,true,true,true,false])
 })
 it('fica desligado sem as duas horas',()=>{
  expect(isQuiet({},as(3))).toBe(false);expect(isQuiet({quiet_from_utc:null,quiet_to_utc:null},as(3))).toBe(false)
  expect(isQuiet({quiet_from_utc:3},as(3))).toBe(false);expect(isQuiet({quiet_from_utc:3,quiet_to_utc:3},as(3))).toBe(false)
 })
})
describe('toque do aviso de venda',()=>{
 const sale={amountCents:49700,currency:'BRL'}
 it('usa o toque do aparelho e a versão de venda alta a partir do limite',()=>{
  expect(saleSound({sale_sound:'gaviao',high_sale_cents:50000},sale)).toBe('gaviao.caf')
  expect(saleSound({sale_sound:'gaviao',high_sale_cents:49700},sale)).toBe('gaviao-alta.caf')
  expect(saleSound({sale_sound:'gaviao',high_sale_cents:100},{...sale,currency:'USD'})).toBe('gaviao.caf')
 })
 it('mantém o som padrão sem escolha, com valor desconhecido ou fora de venda aprovada',()=>{
  expect(saleSound({},sale)).toBe('default');expect(saleSound({sale_sound:'iphone'},sale)).toBe('default')
  expect(saleSound({sale_sound:'../x'},sale)).toBe('default');expect(saleSound({sale_sound:'sphex',high_sale_cents:1},undefined)).toBe('default')
 })
 it('envia a cada aparelho o seu toque',async()=>{
  const sons:string[]=[],eq=async()=>({data:[{token:'a'.repeat(64),sale_sound:'cofre',high_sale_cents:10000},{token:'b'.repeat(64)}],error:null})
  const client={from:(table:string)=>table==='ios_push_devices'?{select:()=>({eq})}:{insert:async()=>({error:null}),update:()=>({match:async()=>({error:null})})}}
  await sendIosToUser({client,userId:'s',eventId:'sale:2',title:'t',body:'b',sale,config:{},deliver:async(_d:unknown,m:{sound:string})=>{sons.push(m.sound);return 200}})
  expect(sons.sort()).toEqual(['cofre-alta.caf','default'])
 })
})
describe('resumo real sem números inventados',()=>{
 it('separa moedas, ignora sandbox e sinaliza quando a Stripe não está disponível',async()=>{
  vi.stubEnv('STRIPE_SECRET_KEY','')
  const rows=[{amount_cents:10000,currency:'BRL',metadata:{stripe_mode:'live'}},{amount_cents:2500,currency:'USD',metadata:{stripe_mode:'live'}},{amount_cents:999999,currency:'BRL',metadata:{stripe_mode:'test'}}]
  const calls:unknown[][]=[]
  const chain={select:()=>chain,eq:(...a:unknown[])=>{calls.push(a);return chain},gte:()=>chain,lt:()=>chain,order:()=>chain,range:async()=>({data:rows,error:null})}
  const result=await buildIosSummary({from:()=>chain},'seller','2026-12-22')
  expect(result.title).toBe('Resumo do dia');expect(result.body).toContain('2 vendas:');expect(result.body).toContain('100,00');expect(result.body).toContain('25,00');expect(result.body).not.toContain('9.999');expect(result.body).toContain('Libera amanhã (prev.): indisponível')
  expect(calls).toContainEqual(['user_id','seller'])
 })
})
