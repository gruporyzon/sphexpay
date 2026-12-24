// Toques de venda: moedas, caixa e sininhos (montados por scripts/sons.py). Cada um tem a versão comum e a da venda alta.
import ONDAS from './toques-ondas.js'
import sphex from './sons/sphex.mp3'
import sphexA from './sons/sphex-alta.mp3'
import gaviao from './sons/gaviao.mp3'
import gaviaoA from './sons/gaviao-alta.mp3'
import cofre from './sons/cofre.mp3'
import cofreA from './sons/cofre-alta.mp3'
import moeda from './sons/moeda.mp3'
import moedaA from './sons/moeda-alta.mp3'
import cristal from './sons/cristal.mp3'
import cristalA from './sons/cristal-alta.mp3'
import black from './sons/black.mp3'
import blackA from './sons/black-alta.mp3'
import placa from './sons/placa.mp3'
import recorde from './sons/recorde.mp3'

const ARQ={sphex,'sphex-alta':sphexA,gaviao,'gaviao-alta':gaviaoA,cofre,'cofre-alta':cofreA,moeda,'moeda-alta':moedaA,cristal,'cristal-alta':cristalA,black,'black-alta':blackA,placa,recorde}
// O código (primeiro nome) é o que o banco e o servidor conhecem; o que aparece na tela é o nome ao lado.
export const TOQUES={sphex:['Pim','Uma moeda, limpa e curta'],moeda:['Queda','Cai, quica e para'],gaviao:['Giro','A moeda gira até deitar'],cofre:['Caixa','O tlim da registradora'],cristal:['Chuva','Um punhado de moedas caindo'],black:['Pim-pim','Duas moedas, uma mais alta']}
export const ALTAS=[10000,30000,50000,100000,500000]
export const duracao=k=>ONDAS[k]?.d||0
/** Som do aviso de uma venda. Vazio = som padrão do iPhone. */
export const somDaVenda=(toque,alta,centavos)=>TOQUES[toque]?toque+(centavos>=alta?'-alta':''):''
/** Desenho da onda, tirado do próprio áudio. */
export const onda=(k,n=44,reta)=>{const o=ONDAS[k],p=o.o.length/n;return `<span class="onda" data-o="${k}" style="--d:${o.d}s;--n:${n}" aria-hidden="true">${Array.from({length:n},(_,i)=>`<i style="--i:${i};--a:${reta?7:Math.max(7,...o.o.slice(Math.floor(i*p),Math.floor((i+1)*p)))}%"></i>`).join('')}</span>`}

const pronto={};let ctx=null,atual=null,vez=0,batidas=[]
export const para=()=>{vez++;batidas.forEach(clearTimeout);batidas=[];if(!atual)return;const{f,g}=atual;atual=null;try{g.gain.setTargetAtTime(0,ctx.currentTime,.02);f.stop(ctx.currentTime+.12)}catch{/* já tinha terminado */}}
/** Toca pelo app. `vibra` acompanha o ritmo do som. Devolve false se não deu para tocar. */
export const toca=async(k,vibra)=>{
 para();const v=vez;if(!ARQ[k])return false
 try{
  // criado dentro do toque da pessoa, como o iPhone exige
  ctx??=new(window.AudioContext||window.webkitAudioContext)();ctx.resume()
  pronto[k]??=fetch(ARQ[k]).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).catch(e=>{delete pronto[k];throw e})
  const b=await pronto[k];if(v!==vez)return false
  const f=ctx.createBufferSource(),g=ctx.createGain();f.buffer=b;f.connect(g).connect(ctx.destination);f.start();const eu=atual={f,g};f.onended=()=>{if(atual===eu)atual=null}
  if(vibra)batidas=ONDAS[k].v.map(([s,forca])=>setTimeout(()=>vibra(forca),s*1e3))
  return true
 }catch{return false}
}
