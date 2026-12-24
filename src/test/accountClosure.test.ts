import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import {afterAll,beforeAll,beforeEach,describe,expect,it,vi} from 'vitest'
// @ts-expect-error Server-only module.
const {accountHandler,confirmouAgora}=await import('../../server/account/handler.js')
// @ts-expect-error Server-only module.
const {resetRateLimitState}=await import('../../server/security/rateLimit.js')

const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222'
let db:PGlite
const n=async(t:string,c:string,u:string)=>Number((await db.query<{n:number}>(`select count(*) n from ${t} where ${c}=$1`,[u])).rows[0].n)
beforeAll(async()=>{
 db=new PGlite()
 // só as colunas e chaves que a exclusão toca, com as mesmas regras de produção (conferidas em 24/12/2026)
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;
 create table auth.users(id uuid primary key);create table auth.sessions(id serial,user_id uuid);
 create table products(id uuid primary key default gen_random_uuid(),seller_id uuid references auth.users on delete cascade,status text default 'active',deleted_at timestamptz,support_email text,producer_display_name text);
 create table product_offers(id uuid primary key default gen_random_uuid(),product_id uuid references products on delete cascade,seller_id uuid references auth.users on delete cascade);
 create table product_checkouts(id uuid primary key default gen_random_uuid(),product_id uuid references products on delete cascade,seller_id uuid references auth.users on delete cascade,offer_id uuid references product_offers on delete restrict);
 create table product_funnel_steps(id serial,seller_id uuid,product_id uuid references products on delete restrict);
 create table product_order_bumps(id serial,seller_id uuid,product_id uuid references products on delete restrict);
 create table stripe_account_requests(user_id uuid references auth.users);
 create table kyc_profiles(user_id uuid references auth.users on delete cascade);create table kyc_documents(user_id uuid);
 create table payment_transactions(user_id uuid references auth.users on delete cascade,product_id uuid references products);
 create table stripe_checkout_orders(seller_id uuid references auth.users,product_id uuid references products);
 create table custom_charges(seller_id uuid);create table affiliate_commission_payments(merchant_id uuid);create table referral_payouts(referrer_id uuid,paid_by uuid);
 create table app_wallet_cards(user_id uuid);create table team_members(owner_id uuid,member_id uuid);`)
 await db.exec(readFileSync('supabase/migrations/20261224120000_account_closure.sql','utf8'))
},30000)
afterAll(()=>db?.close())
beforeEach(async()=>{
 resetRateLimitState();vi.stubEnv('SUPABASE_URL','https://exemplo.supabase.co');vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','x')
 await db.exec(`truncate account_closures,payment_transactions,stripe_checkout_orders,product_funnel_steps,product_order_bumps,product_checkouts,product_offers,products,stripe_account_requests,kyc_profiles,kyc_documents,app_wallet_cards,team_members,auth.sessions,auth.users cascade`)
 for(const u of[a,b])await db.exec(`insert into auth.users values('${u}');insert into auth.sessions(user_id) values('${u}');
  with p as(insert into products(seller_id,support_email) values('${u}','x@y.co') returning id),o as(insert into product_offers(product_id,seller_id) select id,'${u}' from p returning id,product_id)
  insert into product_checkouts(product_id,seller_id,offer_id) select product_id,'${u}',id from o;
  insert into product_funnel_steps(seller_id,product_id) select '${u}',id from products where seller_id='${u}';
  insert into stripe_account_requests values('${u}');insert into kyc_profiles values('${u}');insert into kyc_documents values('${u}');insert into app_wallet_cards values('${u}');insert into team_members values('${u}',null)`)
})
const fecha=async(u:string)=>(await db.query<{r:{kept:boolean}}>('select close_account($1) r',[u])).rows[0].r

describe('excluir conta no banco',()=>{
 it('sem vendas apaga tudo e deixa o login pronto para sair, sem tocar em outra conta',async()=>{
  expect(await fecha(a)).toEqual({kept:false})
  for(const[t,c]of[['products','seller_id'],['product_checkouts','seller_id'],['kyc_profiles','user_id'],['kyc_documents','user_id'],['app_wallet_cards','user_id'],['team_members','owner_id'],['auth.sessions','user_id']]){expect(await n(t,c,a),t).toBe(0);expect(await n(t,c,b),t).toBe(1)}
  await db.query('delete from auth.users where id=$1',[a]);expect(await n('auth.users','id',a)).toBe(0)
 })
 it('com vendas guarda os registros e o cadastro fiscal e tira os produtos do ar',async()=>{
  await db.exec(`insert into payment_transactions select '${a}',id from products where seller_id='${a}'`)
  expect(await fecha(a)).toEqual({kept:true});expect(await fecha(a)).toEqual({kept:true})
  expect(await n('payment_transactions','user_id',a)).toBe(1);expect(await n('kyc_profiles','user_id',a)).toBe(1);expect(await n('kyc_documents','user_id',a)).toBe(0)
  expect((await db.query('select status,support_email,deleted_at is not null fora from products where seller_id=$1',[a])).rows).toEqual([{status:'archived',support_email:null,fora:true}])
  expect((await db.query('select status from products where seller_id=$1',[b])).rows).toEqual([{status:'active'}])
 })
 it('ninguém além do servidor chama a função ou lê o registro',async()=>{
  for(const r of['anon','authenticated']){
   await db.exec(`set role ${r}`)
   await expect(db.query('select close_account($1)',[b])).rejects.toThrow(/permission denied/);await expect(db.query('select * from account_closures')).rejects.toThrow(/permission denied/)
   await db.exec('reset role')
  }
 })
})

const agora=Math.floor(Date.now()/1e3),jwt=(p:object)=>`x.${Buffer.from(JSON.stringify(p)).toString('base64url')}.y`,novo=jwt({aal:'aal1',amr:[{method:'otp',timestamp:agora-60}]})
const chama=async(o:{method?:string,body?:object,user?:object|null,token?:string,kept?:boolean,subs?:object[]})=>{
 const feito:string[]=[],out={status:0,body:{} as Record<string,unknown>}
 const response={status(s:number){out.status=s;return response},json(x:Record<string,unknown>){out.body=x;return response},setHeader(){}}
 const linhas:Record<string,object[]>={stripe_checkout_orders:o.subs?[{stripe_account_id:'acct',subscription_id:'sub_1'}]:[],stripe_connected_accounts:[{stripe_account_id:'acct'}]}
 const consulta=(t:string)=>{const q:Record<string,unknown>={};for(const m of['select','eq','not','limit','update','insert'])q[m]=()=>q;q.then=(f:(v:object)=>unknown)=>Promise.resolve({data:linhas[t]||[],error:null}).then(f);return q}
 const client={from:consulta,rpc:async(f:string)=>{feito.push(f);return{data:f==='close_account'?{kept:o.kept??false}:true,error:null}},storage:{from:()=>({list:async()=>({data:[],error:null}),remove:async()=>({error:null})})},
  auth:{admin:{deleteUser:async()=>{feito.push('apaga');return{error:null}},updateUserById:async(_:string,x:{ban_duration:string,user_metadata:object})=>{feito.push('bloqueia '+x.ban_duration+JSON.stringify(x.user_metadata));return{error:null}}}}}
 const stripe=()=>({subscriptions:{list:()=>(async function*(){yield*(o.subs||[])})()}})
 await accountHandler({method:o.method||'POST',headers:{},body:o.body??{confirm:'EXCLUIR'}},response,{authenticate:async()=>({user:o.user===undefined?{id:a,user_metadata:{full_name:'Ana'}}:o.user,client,token:o.token??novo}),stripe,mode:()=>'live'})
 return{...out,feito}
}
describe('rota de excluir conta',()=>{
 it('exige sessão, confirmação e código recente',async()=>{
  expect((await chama({user:null})).status).toBe(401)
  const semPalavra=await chama({body:{}});expect(semPalavra.status).toBe(400);expect(semPalavra.feito).toEqual([])
  const velho=await chama({token:jwt({amr:[{method:'otp',timestamp:agora-3600}]})});expect(velho.status).toBe(403);expect(velho.feito).toEqual([])
 })
 it('com verificação em duas etapas, o código do e-mail sozinho não basta',()=>{
  const u={factors:[{status:'verified'}]};expect(confirmouAgora(novo,u)).toBe(false);expect(confirmouAgora(jwt({aal:'aal2',amr:[{method:'totp',timestamp:agora}]}),u)).toBe(true);expect(confirmouAgora('lixo',{})).toBe(false)
 })
 it('protege a conta administradora e quem ainda tem assinatura ativa',async()=>{
  const adm=await chama({user:{id:a,app_metadata:{role:'admin'}}});expect([adm.status,adm.feito]).toEqual([409,[]])
  const s=await chama({subs:[{id:'sub_1',status:'active'}]});expect([s.status,s.body.code,s.feito]).toEqual([409,'ACTIVE_SUBSCRIPTIONS',[]])
  expect((await chama({subs:[{id:'sub_1',status:'canceled'},{id:'de_fora',status:'active'}]})).status).toBe(200)
 })
 it('apaga o login sem vendas; com vendas bloqueia e tira o nome',async()=>{
  expect((await chama({})).feito).toEqual(['close_account','apaga'])
  const k=await chama({kept:true});expect(k.body).toEqual({success:true,kept:true});expect(k.feito).toEqual(['close_account','bloqueia 876000h{"full_name":null}'])
 })
 it('GET só informa',async()=>{const g=await chama({method:'GET'});expect(g.body).toEqual({success:true,hasRecords:true,activeSubscriptions:0});expect(g.feito).toEqual(['account_has_records'])})
})
