import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import {afterAll,beforeAll,expect,it} from 'vitest'
import {novaSessao,segue,PADRAO} from '../shared/stage/timeline'

const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222'
const sql=readFileSync('supabase/migrations/20261222090000_app_account_sync.sql','utf8')
let db:PGlite
const como=async<T,>(uid:string,run:()=>Promise<T>)=>{await db.exec(`set role authenticated;set app.uid='${uid}'`);try{return await run()}finally{await db.exec('reset role')}}
beforeAll(async()=>{
 db=new PGlite()
 await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('app.uid',true),'')::uuid$$;grant usage on schema auth to authenticated,anon;create publication supabase_realtime;`)
 await db.query('insert into auth.users values($1),($2)',[a,b])
 // Rodar duas vezes a parte de criação não pode quebrar nem duplicar o aviso em tempo real.
 await db.exec(sql);await db.exec(sql.slice(sql.indexOf('do $$')))
},30000)
afterAll(async()=>{await db?.close()})

it('cada conta só vê e muda a própria linha',async()=>{
 await como(a,()=>db.query("insert into app_account_sync(user_id,locale,locale_at) values($1,'es-ES',5)",[a]))
 expect((await como(b,()=>db.query('select * from app_account_sync'))).rows).toEqual([])
 await expect(como(b,()=>db.query("insert into app_account_sync(user_id,locale) values($1,'en-US')",[a]))).rejects.toThrow()
 expect((await como(b,()=>db.query("update app_account_sync set locale='en-US' returning 1"))).rows).toHaveLength(0)
 expect((await como(b,()=>db.query('delete from app_account_sync returning 1'))).rows).toHaveLength(0)
 await db.exec('set role anon');await expect(db.query('select * from app_account_sync')).rejects.toThrow();await db.exec('reset role')
 expect((await como(a,()=>db.query<{locale:string}>('select locale from app_account_sync'))).rows).toEqual([{locale:'es-ES'}])
})
it('guarda a apresentação e a foto, e recusa o que não serve',async()=>{
 const session=segue(novaSessao({...PADRAO,ontem:true},null,{semente:'banco1'}),PADRAO),put=(column:string,value:unknown)=>como(a,()=>db.query(`insert into app_account_sync(user_id,${column}) values($1,$2) on conflict(user_id) do update set ${column}=excluded.${column}`,[a,value]))
 await put('stage',JSON.stringify({v:1,config:PADRAO,session}))
 await put('avatar','data:image/jpeg;base64,/9j/4AAQSkZJRg==')
 const {rows}=await como(a,()=>db.query<{stage:{session:unknown};locale:string}>('select stage,locale from app_account_sync'));expect(rows[0].stage.session).toEqual(session);expect(rows[0].locale).toBe('es-ES')
 await expect(put('avatar','data:image/svg+xml;base64,PHN2Zz4=')).rejects.toThrow();await expect(put('avatar','javascript:alert(1)')).rejects.toThrow();await expect(put('locale','fr-FR')).rejects.toThrow()
 await expect(put('stage',JSON.stringify([1]))).rejects.toThrow();await expect(put('stage',JSON.stringify({x:'a'.repeat(210000)}))).rejects.toThrow()
 expect((await db.query("select 1 from pg_publication_tables where tablename='app_account_sync'")).rows).toHaveLength(1)
})
