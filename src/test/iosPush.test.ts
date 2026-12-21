import { generateKeyPairSync } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { afterEach,describe,expect,it,vi } from 'vitest'
// @ts-expect-error API serverless JavaScript fora do bundle TypeScript.
import { sendApnsToUser } from '../../server/push/apns.js'

const A='a'.repeat(64),B='b'.repeat(64),U1='11111111-1111-4111-8111-111111111111',U2='22222222-2222-4222-8222-222222222222'
afterEach(()=>{vi.unstubAllEnvs()})

describe('avisos do iPhone',()=>{
 it('cada vendedor só vê os próprios aparelhos e o iPhone segue quem entrou por último',async()=>{
  const db=new PGlite()
  await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key);
   create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('app.uid',true),'')::uuid$$;grant usage on schema auth to authenticated;
   insert into auth.users values('${U1}'),('${U2}');`)
  const migration=readFileSync('supabase/migrations/20261221180000_ios_push_devices.sql','utf8')
  await db.exec(migration);await db.exec(migration)
  const as=async(uid:string,sql:string)=>{await db.exec(`set role authenticated;set app.uid='${uid}'`);try{return (await db.query(sql)).rows}finally{await db.exec('reset role')}}
  await as(U1,`select register_ios_device('${A}')`);await as(U2,`select register_ios_device('${B}')`)
  expect(await as(U1,'select token from ios_push_devices')).toEqual([{token:A}])
  await expect(as(U1,`insert into ios_push_devices(token,user_id) values('${'c'.repeat(64)}','${U1}')`)).rejects.toThrow()
  await expect(as('',`select register_ios_device('${A}')`)).rejects.toThrow('AUTH_REQUIRED')
  await as(U1,`select unregister_ios_device('${B}')`)
  expect(await as(U2,'select token from ios_push_devices')).toEqual([{token:B}])
  await as(U2,`select register_ios_device('${A}')`)
  expect(await as(U1,'select token from ios_push_devices')).toEqual([])
  await db.close()
 })
 it('sem a chave da Apple não consulta nada',async()=>{
  const from=vi.fn()
  expect(await sendApnsToUser({client:{from},userId:U1,eventId:'e',title:'t',body:'b',route:'/app'})).toEqual({sent:0})
  expect(from).not.toHaveBeenCalled()
 })
 it('envia, conta e apaga aparelho que não existe mais',async()=>{
  vi.stubEnv('APNS_KEY_ID','TESTE12345');vi.stubEnv('APNS_KEY_P8',generateKeyPairSync('ec',{namedCurve:'P-256'}).privateKey.export({type:'pkcs8',format:'pem'}).toString())
  const removed=vi.fn(async()=>({error:null})),client={from:()=>({select:()=>({eq:async()=>({data:[{token:A,environment:'production'},{token:B,environment:'production'}],error:null})}),delete:()=>({in:removed})})}
  const deliverer=vi.fn(async()=>[{status:200,reason:''},{status:410,reason:'Unregistered'}])
  expect(await sendApnsToUser({client,userId:U1,eventId:'sale:1',title:'Venda aprovada!',body:'Valor: R$ 197,00',route:'/app',deliverer})).toEqual({sent:1})
  expect(removed).toHaveBeenCalledWith('token',[B])
  expect(await sendApnsToUser({client,userId:U1,eventId:'x',title:'t',body:'b',route:'/app',deliverer:async()=>{throw new Error('fora')}})).toEqual({sent:0})
 })
})
