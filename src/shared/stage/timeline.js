// Linha do tempo da apresentação, a mesma no site e no app do iPhone.
// Cada venda sai de uma conta exata (semente + hora), então dois aparelhos com a mesma sessão mostram as mesmas vendas,
// no mesmo segundo e com o mesmo valor, sem gravar venda nenhuma. Valores em centavos inteiros da moeda escolhida.
import {LUGARES,NOMES_BR,NOMES_EN} from './names.js'

export const PASSOS=[2,3,5,8,10,15,20,30,45,60,120,180,300,600]
export const ALVOS=[0,10,20,30,50,100,200,500]
export const PLACAS=[1e6,1e7,5e7,1e8,5e8] // sempre em centavos de real
export const MOEDAS=['BRL','EUR','USD']
export const ALCANCES=[7,30,60]
export const LIBERA=['agora','d2','semana']
export const METODOS={BRL:['pix','cartao','boleto','apple'],EUR:['cartao','apple','transf'],USD:['cartao','apple','transf']}
export const TAXA=.035,MAX=1e10,MAX_DIA=1e9,MAX_VIVAS=4000,MAX_LIGADA=6*36e5,VALIDADE=24*36e5
const D=864e5
const MODELOS=[['Mentoria script',{BRL:49700,EUR:29700,USD:34700}],['E-book Funil',{BRL:4790,EUR:1900,USD:2400}],['Curso Tráfego',{BRL:19700,EUR:9700,USD:11700}],['Comunidade SaaS',{BRL:9700,EUR:3900,USD:4700}]]
export const COTACAO={BRL:1,EUR:6.07,USD:5.68}

export const PADRAO={moeda:'BRL',ini:0,ontem:false,de:20000,ate:23000,cresce:true,dias:60,libera:'semana',passo:4,exato:true,alvo:0,ticket:100,aprovacao:100,reembolso:0,aviso:true,ilha:true,q:4,un:'min',forma:'as',tipos:{venda:true,pixg:true,meta:false,saque:false,rec:false,est:false,dia:false}}
const int=(v,a,b,p)=>Number.isInteger(v)&&v>=a&&v<=b?v:p,sim=(v,p)=>typeof v==='boolean'?v:p,um=(v,l,p)=>l.includes(v)?v:p
export function limpaAjustes(x){
 const o=x&&typeof x==='object'?x:{},P=PADRAO
 return{moeda:um(o.moeda,MOEDAS,P.moeda),ini:int(o.ini,0,MAX,P.ini),ontem:sim(o.ontem,P.ontem),de:int(o.de,0,MAX_DIA,P.de),ate:int(o.ate,0,MAX_DIA,P.ate),cresce:sim(o.cresce,P.cresce),dias:um(o.dias,ALCANCES,P.dias),libera:um(o.libera,LIBERA,P.libera),
  passo:int(o.passo,0,PASSOS.length-1,P.passo),exato:sim(o.exato,P.exato),alvo:int(o.alvo,0,ALVOS.length-1,P.alvo),ticket:int(o.ticket,30,300,P.ticket),aprovacao:int(o.aprovacao,0,100,P.aprovacao),reembolso:int(o.reembolso,0,100,P.reembolso),aviso:sim(o.aviso,P.aviso),ilha:sim(o.ilha,P.ilha),
  q:int(o.q,1,30,P.q),un:um(o.un,['seg','min','hora'],P.un),forma:um(o.forma,['av','il','as'],P.forma),tipos:Object.fromEntries(Object.keys(P.tipos).map(k=>[k,sim(o.tipos?.[k],P.tipos[k])]))}
}

/* sorteio com semente: o mesmo texto dá sempre a mesma sequência */
export function sorteio(texto){let h=2166136261;for(let i=0;i<texto.length;i++)h=Math.imul(h^texto.charCodeAt(i),16777619);return()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const embaralha=(l,r)=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

/** Produtos da apresentação: os que a pessoa cadastrou; sem nenhum, os quatro de exemplo. */
export function produtos(cadastrados,moeda,cotacao=COTACAO){
 const l=(cadastrados||[]).filter(p=>p&&p.name&&Number.isInteger(p.cents)&&p.cents>0).slice(0,12).map(p=>{const de=MOEDAS.includes(p.currency)?p.currency:'BRL';return{id:String(p.id),n:String(p.name).slice(0,80),c:de===moeda?p.cents:Math.max(100,Math.round(p.cents*cotacao[de]/cotacao[moeda]/100)*100)}})
 return l.length?l:MODELOS.map(([n,c],i)=>({id:'exemplo-'+(i+1),n,c:c[moeda]}))
}
const trecho=(g,from,extra={})=>({from,to:null,passo:g.passo,exato:g.exato,ticket:g.ticket,alvo:g.alvo,aprovacao:g.aprovacao??100,reembolso:g.reembolso??0,metodos:2,...extra})
export function novaSessao(ajustes,cadastrados,{agora=Date.now(),zero=new Date(agora).setHours(0,0,0,0),cotacao=COTACAO,semente=Math.random().toString(36).slice(2,12)}={}){
 const g=limpaAjustes(ajustes),c={...COTACAO,...cotacao,BRL:1},de=Math.min(g.de||g.ate,g.ate||g.de),ate=Math.max(g.de,g.ate)
 return{id:semente,zero,em:agora,moeda:g.moeda,taxa:c[g.moeda],metodos:2,prod:produtos(cadastrados,g.moeda,c),ini:g.ini,hist:g.ontem&&ate>0?{de,ate,cresce:g.cresce,dias:g.dias}:null,libera:g.libera,trechos:[],saques:[],mexeu:agora}
}
export const sessaoViva=(s,agora=Date.now())=>!!s&&typeof s==='object'&&Array.isArray(s.trechos)&&agora-s.mexeu<VALIDADE
/** Confere o que veio da conta antes de usar: qualquer coisa fora do formato vira "sem apresentação". */
export function limpaSessao(s){
 try{if(!s||!/^[\w-]{4,24}$/.test(s.id)||!MOEDAS.includes(s.moeda)||!(s.taxa>0&&s.taxa<100)||!Array.isArray(s.prod)||!s.prod.length||!Array.isArray(s.trechos)||s.trechos.length>400||!Array.isArray(s.saques))return null
  const n=(v,a=0,b=MAX)=>{if(!Number.isInteger(v)||v<a||v>b)throw 0;return v},t=v=>n(v,0,9e12)
  return{id:s.id,zero:t(s.zero),em:t(s.em),moeda:s.moeda,taxa:s.taxa,...(s.metodos===2?{metodos:2}:{}),prod:s.prod.slice(0,12).map(p=>({id:String(p.id).slice(0,60),n:String(p.n).replace(/[<>&"'`]/g,'').slice(0,80),c:n(p.c,1)})),ini:n(s.ini),
   hist:s.hist?{de:n(s.hist.de,0,MAX_DIA),ate:n(s.hist.ate,1,MAX_DIA),cresce:!!s.hist.cresce,dias:um(s.hist.dias,ALCANCES,30)}:null,libera:um(s.libera,LIBERA,'semana'),
   trechos:s.trechos.map(x=>({from:t(x.from),to:x.to==null?null:t(x.to),passo:n(x.passo,0,PASSOS.length-1),exato:!!x.exato,ticket:n(x.ticket,30,300),alvo:n(x.alvo,0,ALVOS.length-1),aprovacao:int(x.aprovacao,0,100,100),reembolso:int(x.reembolso,0,100,0),...(x.metodos===2?{metodos:2}:{}),...(x.ja?{ja:1}:{}),...(x.falta?{falta:n(x.falta,1,500)}:{})})),
   saques:s.saques.slice(0,200).map(q=>({id:String(q.id).slice(0,40),c:n(q.c,1),t:t(q.t)})),mexeu:t(s.mexeu)}}catch{return null}
}

export class Linha{
 constructor(s){
  this.s=s;this.rows=[];this.nasce=[];this.viva=0;this.brl=0;this.nomes=embaralha(s.moeda==='BRL'?NOMES_BR:NOMES_EN,sorteio(s.id+':nomes'));this.seq=0
  this.historia();this.rows.sort((a,b)=>b.t-a.t)
  this.k=0;this.abre();this.ate=-1
 }
 /* uma venda: r é o sorteio da vez */
 faz(t,p,c,tipo,r,metodos=this.s.metodos){
  const s=this.s,x=r(),M=METODOS[s.moeda],m=s.moeda==='BRL'&&metodos===2?(x<.50?'pix':x<.82?'cartao':x<.92?'apple':'boleto'):(x<.58?M[0]:x<.92?M[1]:M[2]),l=LUGARES[s.moeda][Math.floor(r()*8)],n=r(),na=m==='pix'||m==='apple'||tipo==='ini'
  const dias=na||s.libera==='agora'?0:s.libera==='d2'?2:m==='boleto'?1+Math.floor(n*3):1+Math.floor(n*6),tx=Math.round(c*TAXA)
  return{id:s.id+'-'+(++this.seq),t,p,c,tx,liq:c-tx,brl:Math.round(c*s.taxa),n:this.nomes[this.seq%this.nomes.length],m,cid:l,tipo,sai:dias?s.zero+Math.floor((t-s.zero)/D)*D+dias*D:t}
 }
 /* reparte um total em vendas com o preço dos produtos; a última fecha a conta exata */
 reparte(total,maxN,r){
  const pr=this.s.prod,medio=pr.reduce((a,p)=>a+p.c,0)/pr.length,k=Math.max(1,Math.ceil(total/medio/maxN)),l=[];let falta=total
  while(falta>0){const c=pr.map((p,i)=>[p.c*k,i]).filter(x=>x[0]<=falta);if(!c.length||l.length>=maxN*2){if(l.length)l[l.length-1][0]+=falta;else l.push([falta,pr.reduce((a,p,i)=>p.c<pr[a].c?i:a,0)]);break}const x=c[Math.floor(r()*c.length)];l.push([...x]);falta-=x[0]}
  return l
 }
 historia(){
  const{s}=this,r=sorteio(s.id+':dias'),hora=()=>{const a=r();return(a<.12?r()*8:8+(r()+r())/2*15.9)*36e5}
  if(s.hist){
   let{de,ate}=s.hist;const n=s.hist.dias
   // faixa apertada demais para dias diferentes: abre um pouco para os dois lados
   if(ate-de<ate*.06){de=Math.max(1,Math.round(de*.95));ate=Math.round(ate*1.05)+n*10}
   const usados=new Set(),teto=Math.max(8,Math.min(24,Math.floor(1300/n)))
   for(let d=1;d<=n;d++){const rumo=1-(d-1)/Math.max(1,n-1),x=s.hist.cresce?.68*rumo+.32*r():r();let v=Math.max(1,Math.round((de+(ate-de)*x)/10)*10);while(usados.has(v))v+=v+10<=ate?10:-10*(1+usados.size)||1;v=Math.abs(v)||d;while(usados.has(v))v++
    usados.add(v);for(const[c,p]of this.reparte(v,teto,r))this.poe(this.faz(s.zero-d*D+Math.floor(hora()),p,c,'hist',r))}
  }
  if(s.ini){const ri=sorteio(s.id+':ini'),hoje=Math.max(1,s.em-s.zero-6e4)
   for(const[c,p]of this.reparte(s.ini,120,ri)){const d=s.hist?0:Math.floor(ri()*7);this.poe(this.faz(d?s.zero-d*D+Math.floor(ri()*(D-1)):Math.min(s.em,s.zero+Math.floor(ri()*hoje)),p,c,'ini',ri))}}
 }
 poe(v){this.rows.push(v);this.brl+=v.brl}
 abre(){const x=this.s.trechos[this.k];this.cur=null;if(!x)return;this.cur={x,r:sorteio(this.s.id+':t'+this.k),mira:null,tentativas:0,aprovadas:0,fim:Math.min(x.to??Infinity,x.from+MAX_LIGADA)};this.cur.prox=this.prepara(x.ja?x.from:x.from+this.espera())}
 espera(){const{x,r}=this.cur;return PASSOS[x.passo]*1e3*(x.exato?1:.55+r()*.9)}
 /* a próxima venda já fica pronta: dá para agendar avisos com o app fechado */
 prepara(t){
  const{x,r}=this.cur,s=this.s,p=Math.floor(r()*s.prod.length);let c=Math.max(100,Math.round(s.prod[p].c*x.ticket/1000)*10)
  if(x.alvo){let m=this.cur.mira;if(!m){const pl=PLACAS.find(v=>v>this.brl);if(pl){const n=this.cur.jaMirou?ALVOS[x.alvo]:x.falta||ALVOS[x.alvo],w=Array.from({length:n},()=>.7+r()*.6);m=this.cur.mira={pl,n,i:0,w,soma:w.reduce((a,b)=>a+b,0),total:Math.ceil((pl-this.brl)/s.taxa)};this.cur.jaMirou=true}}
   if(m){const resta=Math.ceil((m.pl-this.brl)/s.taxa);c=m.i>=m.n-1?Math.max(1,resta):Math.max(1,Math.min(resta-(m.n-m.i-1),Math.floor(m.total*m.w[m.i]/m.soma/100)*100||1))}}
  const v=this.faz(Math.round(t),p,c,'viva',r,x.metodos??s.metodos)
  // Taxas independentes: uma recusa só acontece no cartão; reembolso conta como aprovado
  // para a taxa de aprovação, mas nunca entra no faturamento nem no saldo.
  // A contagem acumulada arredondada limita o erro à unidade e é reproduzível em qualquer aparelho.
  const i=++this.cur.tentativas,a=x.aprovacao??100,b=x.reembolso??0
  const ok=Math.round(i*a/100)>Math.round((i-1)*a/100)
  if(!ok){v.status='declined';v.m='cartao'}
  else{const j=++this.cur.aprovadas;if(Math.round(j*b/100)>Math.round((j-1)*b/100))v.status='refunded'}
  if(v.status){v.brl=0;v.liq=0;v.tx=0}
  if(!x.exato&&(v.m==='pix'||v.m==='transf')&&r()<.16&&!v.status)v.pend=3500
  return v
 }
 /** Anda até a hora pedida e devolve as vendas que caíram nesse passo, da mais antiga para a mais nova. */
 anda(agora=Date.now()){
  const novas=[]
  while(this.cur){
   const v=this.cur.prox
   if(this.viva>=MAX_VIVAS||v.t>=this.cur.fim){if(this.cur.x.to===null&&agora<this.cur.fim&&this.viva<MAX_VIVAS)break;if(this.cur.fim>agora&&this.viva<MAX_VIVAS)break;if(this.k===this.s.trechos.length-1){this.acabou=true;break}this.falta=0;this.k++;this.abre();continue}
   if(v.t>agora)break
   this.rows.unshift(v);this.brl+=v.brl;this.viva++;novas.push(v)
   const m=this.cur.mira;if(m&&!v.status&&(++m.i>=m.n||this.brl>=m.pl))this.cur.mira=null
   this.cur.prox=this.prepara(v.t+this.espera())
  }
  this.ate=agora;return novas
 }
 /** Está rodando agora? */
 get ligada(){const x=this.s.trechos.at(-1);return!!x&&x.to===null&&!this.acabou}
 get proxima(){return this.ligada&&this.cur?this.cur.prox:null}
 /** Quantas vendas faltam para a placa mirada, para continuar de onde parou. */
 get faltam(){const m=this.cur?.mira;return m?m.n-m.i:0}
 /** As próximas vendas, sem mexer nesta linha: para agendar avisos com o app fechado. */
 adiante(ms,max=60){const l=new Linha(this.s);l.anda(this.ate);return l.anda(this.ate+ms).slice(0,max)}
}

/* mudanças: devolvem uma sessão nova, nunca alteram a antiga */
const muda=(s,o,agora)=>({...s,...o,mexeu:Math.max(agora,s.mexeu+1)})
const fecha=(s,agora)=>s.trechos.map(x=>x.to===null?{...x,to:Math.max(x.from,agora)}:x)
export const pausa=(s,agora=Date.now())=>muda(s,{trechos:fecha(s,agora)},agora)
export function segue(s,ajustes,{agora=Date.now(),falta=0,ja=false}={}){
 const l=fecha(s,agora).filter(x=>x.to>x.from),x=trecho(ajustes,agora,{...(ja?{ja:1}:{}),...(falta&&ajustes.alvo?{falta}:{})})
 return muda(s,{trechos:[...l,x].slice(-400)},agora)
}
export const saca=(s,c,agora=Date.now())=>muda(s,{saques:[{id:'saque-'+agora.toString(36),c,t:agora},...s.saques]},agora)

/* contas */
export const vendido=l=>l.reduce((a,v)=>a+(v.status?0:v.c),0),liquido=l=>l.reduce((a,v)=>a+(v.status?0:v.liq),0)
/** Quanto a venda põe na carteira: o valor inicial entra inteiro, para a carteira abrir no número escolhido. */
export const entra=v=>v.status?0:v.tipo==='ini'?v.c:v.liq
export function saldo(rows,saques,agora=Date.now()){let livre=0,preso=0;for(const v of rows)if(v.sai<=agora)livre+=entra(v);else preso+=entra(v);return{livre:Math.max(0,livre-saques.reduce((a,q)=>a+q.c,0)),preso}}
/** Agenda: o que entrou nos últimos 7 dias e o que fica livre para sacar hoje e nos próximos 6. */
export function agenda(rows,agora=Date.now(),zero=new Date(agora).setHours(0,0,0,0)){
 const dias=Array.from({length:7},(_,i)=>({t:zero+i*D,c:0,n:0}));let entrou=0,depois=0
 for(const v of rows){if(v.status)continue;if(v.t>=zero-6*D&&v.t<=agora)entrou+=entra(v);if(v.sai<=agora&&v.sai<zero)continue;const i=Math.floor((v.sai-zero)/D);if(i>6)depois+=entra(v);else if(i>=0){dias[i].c+=entra(v);dias[i].n++}}
 return{dias,entrou,semana:dias.reduce((a,d)=>a+d.c,0),depois}
}
