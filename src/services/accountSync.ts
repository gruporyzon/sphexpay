// Mantém o site e o app do iPhone iguais na mesma conta: idioma, foto, cartões e apresentação.
// A tabela só aceita a própria conta (RLS). Sem internet ou sem a tabela, cada coisa continua valendo neste aparelho.
import {supabase} from '../lib/supabase'

export type SyncRow={locale:string|null;locale_at:number;avatar:string|null;avatar_at:number;stage:unknown;stage_at:number;cards_at:number}
type Column='locale'|'avatar'|'stage'|'cards'
type Listener=(row:SyncRow)=>void
const heads='locale,locale_at,avatar_at,stage_at,cards_at'
const empty:SyncRow={locale:null,locale_at:0,avatar:null,avatar_at:0,stage:null,stage_at:0,cards_at:0}
let owner='',row:SyncRow={...empty},stop:(()=>void)|null=null,reading=false,again=false
const listeners=new Set<Listener>(),waiting=new Map<Column,ReturnType<typeof setTimeout>>()
const tell=()=>listeners.forEach(listener=>listener(row))
const number=(value:unknown)=>{const n=Number(value);return Number.isFinite(n)&&n>0?n:0}

async function read(){
 if(!supabase||!owner)return
 if(reading){again=true;return}
 reading=true
 const user=owner
 try{
  const head=await supabase.from('app_account_sync').select(heads).eq('user_id',user).maybeSingle()
  if(head.error||!head.data||user!==owner)return
  const data=head.data as unknown as Record<string,unknown>,next:SyncRow={...row}
  const heavy=[number(data.avatar_at)>row.avatar_at&&'avatar',number(data.stage_at)>row.stage_at&&'stage'].filter(Boolean) as string[]
  let changed=false
  if(number(data.locale_at)>row.locale_at){next.locale=typeof data.locale==='string'?data.locale:null;next.locale_at=number(data.locale_at);changed=true}
  if(number(data.cards_at)>row.cards_at){next.cards_at=number(data.cards_at);changed=true}
  if(heavy.length){
   const body=await supabase.from('app_account_sync').select([...heavy,...heavy.map(name=>name+'_at')].join(',')).eq('user_id',user).maybeSingle()
   if(!body.error&&body.data&&user===owner){
    const value=body.data as unknown as Record<string,unknown>
    // Se este aparelho mudou algo enquanto a leitura estava a caminho, vale o mais novo.
    if('avatar' in value&&number(value.avatar_at)>row.avatar_at){next.avatar=typeof value.avatar==='string'?value.avatar:null;next.avatar_at=number(value.avatar_at);changed=true}
    if('stage' in value&&number(value.stage_at)>row.stage_at){next.stage=value.stage;next.stage_at=number(value.stage_at);changed=true}
   }
  }
  if(!changed||user!==owner)return
  row={locale:next.locale_at>row.locale_at?next.locale:row.locale,locale_at:Math.max(next.locale_at,row.locale_at),avatar:next.avatar_at>row.avatar_at?next.avatar:row.avatar,avatar_at:Math.max(next.avatar_at,row.avatar_at),stage:next.stage_at>row.stage_at?next.stage:row.stage,stage_at:Math.max(next.stage_at,row.stage_at),cards_at:Math.max(next.cards_at,row.cards_at)}
  tell()
 }catch{/* sem internet: tenta de novo na próxima volta */}finally{reading=false;if(again){again=false;void read()}}
}
async function write(column:Column){
 waiting.delete(column)
 if(!supabase||!owner)return
 const record:Record<string,unknown>={user_id:owner,updated_at:new Date().toISOString(),[column+'_at']:row[(column+'_at') as 'locale_at']}
 if(column!=='cards')record[column]=row[column]
 try{const{error}=await supabase.from('app_account_sync').upsert(record,{onConflict:'user_id'});if(error)throw error}catch{
  // Uma nova tentativa quando a conexão voltar; o valor deste aparelho continua guardado aqui.
  if(typeof addEventListener==='function')addEventListener('online',()=>void write(column),{once:true})
 }
}
/** Guarda uma mudança feita aqui e manda para os outros aparelhos. */
export function shareChange(column:Column,value?:unknown,delay=0){
 const key=(column+'_at') as 'locale_at',at=Math.max(Date.now(),row[key]+1)
 row={...row,...(column==='cards'?{}:{[column]:value}),[key]:at}
 clearTimeout(waiting.get(column))
 waiting.set(column,setTimeout(()=>void write(column),delay))
 return at
}
export const syncedRow=()=>row
export function onAccountSync(listener:Listener){listeners.add(listener);return()=>{listeners.delete(listener)}}
export const refreshAccount=()=>void read()

/** Liga a conta: lê uma vez, escuta na hora e confere ao voltar para a aba. */
export function connectAccount(userId:string){
 if(owner===userId&&stop)return stop
 stop?.()
 owner=userId;row={...empty}
 const client=supabase
 if(!client)return()=>{}
 void read()
 const channel=client.channel('account-'+userId).on('postgres_changes',{event:'*',schema:'public',table:'app_account_sync',filter:`user_id=eq.${userId}`},()=>void read()).subscribe()
 const back=()=>{if(!document.hidden)void read()},timer=setInterval(back,12_000)
 document.addEventListener('visibilitychange',back);addEventListener('focus',back)
 stop=()=>{if(owner!==userId)return;waiting.forEach((id,column)=>{clearTimeout(id);void write(column)});stop=null;owner='';row={...empty};clearInterval(timer);document.removeEventListener('visibilitychange',back);removeEventListener('focus',back);void client.removeChannel(channel)}
 return stop
}
