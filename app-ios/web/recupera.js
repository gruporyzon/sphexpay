// Recuperar vendas: junta cobranças em aberto e compras não concluídas, sem repetir a mesma pessoa no mesmo produto.
const D=864e5
/** c = custom_charges do vendedor, a = my_abandoned_checkouts. */
export function parados(c,a,site,agora=Date.now()){
 const l=c.filter(x=>x.s==='open'&&x.url).map(x=>({id:x.id,k:'cob',n:x.n,e:x.e,p:x.p,c:x.c,url:x.url,ate:x.ate,t:x.t})),v=new Set()
 for(const x of [...a].sort((p,q)=>q.t-p.t)){const k=x.e+'|'+x.pid;if(agora-x.t>30*D||v.has(k))continue;v.add(k);l.push({id:x.id,k:x.s==='declined'?'rec':'pend',n:x.n,e:x.e,p:x.p,c:x.c,url:x.pid?site+'/p/'+x.pid:'',t:x.t})}
 return l.sort((x,y)=>y.t-x.t)
}
/** Lembrete com resultado: a cobrança foi paga, ou a compra saiu da lista e o mesmo produto vendeu depois do lembrete. */
export function voltou(lembr,c,a,vendas,desde){
 const pg=new Map(c.filter(x=>x.s==='paid'&&x.pago).map(x=>[x.id,x])),ab=new Set(a.map(x=>x.id));let s=0;const usadas=new Set()
 for(const[id,r]of Object.entries(lembr)){
  const q=pg.get(id);if(q){if(q.pago>=r.h&&q.pago>=desde)s+=q.c;continue}
  if(r.k==='cob'||ab.has(id))continue
  const v=vendas.find(x=>x.s==='pago'&&!usadas.has(x.id)&&x.t>r.h&&x.t>=desde&&x.p===r.p&&x.n===r.n);if(v){usadas.add(v.id);s+=v.c}
 }
 return s
}
export const prazo=(ate,agora=Date.now())=>{const h=new Date(agora),[y,m,d]=String(ate).split('-').map(Number),n=Math.round((Date.UTC(y,m-1,d)-Date.UTC(h.getFullYear(),h.getMonth(),h.getDate()))/D);return n<0?'Venceu':n===0?'Vence hoje':n===1?'Vence amanhã':`Vence em ${n} dias`}
/** Mensagem para o cliente. Sai sempre em português: é quem compra que lê, e as cobranças são em real. */
export const mensagem=(x,valor)=>{const n=x.n.split(' ')[0],fim=x.url?`\n${x.url}`:'',f='\n\nQualquer dúvida, me chama.'
 return x.k==='cob'?`Oi, ${n}! Sua cobrança de ${x.p}, no valor de ${valor}, ainda está em aberto. Para concluir, é só abrir este link:${fim}${f}`
 :x.k==='rec'?`Oi, ${n}! O pagamento de ${x.p} não foi aprovado. Você pode tentar de novo ou escolher outra forma de pagamento${x.url?' por aqui:':'.'}${fim}${f}`
 :`Oi, ${n}! Vi que você começou a compra de ${x.p}, mas o pagamento não foi concluído. Se ainda quiser, é só continuar${x.url?' por aqui:':'.'}${fim}${f}`}
export const correio=(x,t)=>`mailto:${encodeURIComponent(x.e)}?subject=${encodeURIComponent(x.p)}&body=${encodeURIComponent(t)}`
