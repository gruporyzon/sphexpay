// Conta ligada ao site: idioma, foto, cartões e apresentação. O que muda num lado chega no outro na hora.
// Sem internet, a mudança vale aqui e sobe quando a conexão voltar.
import {sb} from './dados.js'
const COL=['locale','avatar','stage','cards'],zero=()=>({locale:null,locale_at:0,avatar:null,avatar_at:0,stage:null,stage_at:0,cards_at:0})
let dono='',lin=zero(),canal=null,lendo=false,outra=false,rel=null;const ouve=new Set(),esp={},falta=new Set()
const n=v=>{const x=Number(v);return Number.isFinite(x)&&x>0?x:0}
async function le(){
 if(!dono)return;if(lendo){outra=true;return}lendo=true;const u=dono
 try{
  const{data:h,error}=await sb.from('app_account_sync').select('locale,locale_at,avatar_at,stage_at,cards_at').eq('user_id',u).maybeSingle();if(error||!h||u!==dono)return
  const pes=['avatar','stage'].filter(k=>n(h[k+'_at'])>lin[k+'_at']);let muda=false,c={}
  if(pes.length){const r=await sb.from('app_account_sync').select([...pes,...pes.map(k=>k+'_at')].join(',')).eq('user_id',u).maybeSingle();if(r.error||!r.data||u!==dono)return;c=r.data}
  // vale o mais novo: algo mudado aqui enquanto a leitura vinha não é desfeito
  if(n(h.locale_at)>lin.locale_at){lin.locale=h.locale;lin.locale_at=n(h.locale_at);muda=true}
  if(n(h.cards_at)>lin.cards_at){lin.cards_at=n(h.cards_at);muda=true}
  for(const k of pes)if(n(c[k+'_at'])>lin[k+'_at']){lin[k]=c[k];lin[k+'_at']=n(c[k+'_at']);muda=true}
  if(muda)ouve.forEach(f=>f(lin))
 }catch{/* sem internet */}finally{lendo=false;if(outra){outra=false;le()}}
}
async function grava(k){
 if(!dono)return;const r={user_id:dono,updated_at:new Date().toISOString(),[k+'_at']:lin[k+'_at']};if(k!=='cards')r[k]=lin[k]
 try{const{error}=await sb.from('app_account_sync').upsert(r,{onConflict:'user_id'});if(error)throw error;falta.delete(k)}catch{falta.add(k)}
}
export function manda(k,v,ms=0){if(!COL.includes(k))return 0;const t=Math.max(Date.now(),lin[k+'_at']+1);if(k!=='cards')lin[k]=v;lin[k+'_at']=t;clearTimeout(esp[k]);if(ms)esp[k]=setTimeout(()=>grava(k),ms);else grava(k);return t}
export const linha=()=>lin,escuta=f=>{ouve.add(f)}
export const confere=()=>{falta.forEach(grava);return le()}
export function liga(uid){
 desliga();dono=uid;le()
 canal=sb.channel('conta-'+uid).on('postgres_changes',{event:'*',schema:'public',table:'app_account_sync',filter:`user_id=eq.${uid}`},()=>le()).subscribe()
 rel=setInterval(()=>{if(!document.hidden)confere()},12e3)
}
export function desliga(){if(canal)sb.removeChannel(canal);canal=null;clearInterval(rel);dono='';lin=zero();falta.clear()}
