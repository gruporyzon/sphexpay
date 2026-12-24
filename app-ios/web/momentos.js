// Recorde do dia, resumo da semana, modo foco e ficha do cliente: só contas, sem tela. Valores sempre em centavos.
const zero=t=>{const d=new Date(t);return new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime()},mais=(t,n)=>{const d=new Date(t);return new Date(d.getFullYear(),d.getMonth(),d.getDate()+n).getTime()}
const soma=l=>l.reduce((s,v)=>s+v.c,0)
const campeao=l=>{const o={};l.forEach(v=>{const x=o[v.p]??=[0,0];x[0]++;x[1]+=v.c});const m=Object.entries(o).sort((a,b)=>b[1][1]-a[1][1]||b[1][0]-a[1][0])[0];return m?{n:m[0],q:m[1][0],c:m[1][1]}:null}

/** Melhor dia antes de hoje. `l` = vendas pagas {t,c}; `antes` = recorde já conhecido, de quando a lista não alcança. */
export function melhorDia(l,hoje,antes){
 const o={};l.forEach(v=>{if(v.t<hoje){const k=zero(v.t);o[k]=(o[k]||0)+v.c}})
 let r=antes?.c?{c:antes.c,d:antes.d}:null;Object.entries(o).forEach(([d,c])=>{if(!r||c>r.c)r={c,d:+d}})
 return r&&{...r,dias:Math.max(Object.keys(o).length,antes?.dias||0)}
}
/** Só é recorde com pelo menos três dias de venda antes: no começo, todo dia seria recorde. */
export const bateu=(feito,melhor)=>!!melhor&&melhor.dias>=3&&melhor.c>0&&feito>melhor.c

/** Semana de segunda a domingo. No domingo é a que está fechando; nos outros dias, a última que fechou. */
export function semanaDe(l,agora=Date.now()){
 const h=zero(agora),w=new Date(h).getDay(),ini=mais(h,w===0?-6:-6-w),b=k=>l.filter(v=>v.t>=mais(ini,k)&&v.t<mais(ini,k+7)),s=b(0),a=b(-7)
 const dias=Array.from({length:7},(_,k)=>{const i=mais(ini,k),f=mais(ini,k+1),x=s.filter(v=>v.t>=i&&v.t<f);return{t:i,c:soma(x),n:x.length}}),m=[...dias].sort((x,y)=>y.c-x.c)[0],t=soma(s),ta=soma(a)
 return{ini,fim:mais(ini,6),tot:t,n:s.length,dif:ta?Math.round((t/ta-1)*100):null,dias,melhor:m.c?m:null,prod:campeao(s)}
}

/** Modo foco: {on,de,ate} em horas do iPhone. */
export const noFoco=(f,d=new Date())=>{if(!f?.on||f.de===f.ate)return false;const h=d.getHours();return f.de<f.ate?h>=f.de&&h<f.ate:h>=f.de||h<f.ate}
/** A noite que acabou de passar, enquanto ainda é novidade (seis horas). */
export function noite(f,l,agora=Date.now()){
 if(!f?.on||f.de===f.ate)return null;const h=zero(agora),fim=new Date(h).setHours(f.ate),ini=new Date(f.de<f.ate?h:mais(h,-1)).setHours(f.de)
 if(agora<fim||agora>fim+6*36e5)return null;const s=l.filter(v=>v.t>=ini&&v.t<fim);return s.length?{n:s.length,c:soma(s),prod:campeao(s),maior:Math.max(...s.map(v=>v.c)),dia:h}:null
}
/** Hora do iPhone → hora UTC, que é como o servidor guarda. */
export const emUtc=(h,d=new Date())=>{const x=new Date(d);x.setHours(h,0,0,0);return x.getUTCHours()}
/** Avisos programados neste iPhone: domingo à noite e a manhã depois do foco. */
export function extras({foco,semana},agora=Date.now()){
 const l=[],h=zero(agora)
 for(let k=0;k<7;k++){const d=mais(h,k),t=new Date(d).setHours(20,40);if(semana&&new Date(d).getDay()===0&&t>agora+5e3)l.push({t,k:'semana'})}
 if(foco?.on&&foco.de!==foco.ate)for(let k=0;k<3;k++){const t=new Date(mais(h,k)).setHours(foco.ate,0);if(t>agora+5e3)l.push({t,k:'noite'})}
 return l
}

// o nome é o que liga uma compra à outra: a venda não traz e-mail
export const chaveCliente=n=>String(n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim()
export function ficha(l,nome){
 const k=chaveCliente(nome);if(!k||k==='cliente')return null
 const s=l.filter(v=>chaveCliente(v.n)===k).sort((a,b)=>b.t-a.t),p=s.filter(v=>v.s==='pago');if(!s.length)return null
 return{n:s[0].n,l:s,pagas:p.length,tot:soma(p),medio:p.length?Math.round(soma(p)/p.length):0,desde:s.at(-1).t,prod:campeao(p),ult:p[0]||s[0]}
}
