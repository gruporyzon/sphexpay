// Conexões: de cada forma de pagamento até cada produto, no preto puro. O texto fica dentro dos blocos e o meio é só das linhas:
// fios finos que saem juntos de um ponto, se abrem e chegam juntos no outro, com uma luz de cauda longa indo da esquerda para a direita.
// Recebe textos já limpos (sem HTML). Tocar em um bloco acende só o caminho dele.
const LE=80,LD=116,V=6
const blocos=(itens,h)=>{const util=h-V*(itens.length-1),min=Math.min(38,util/itens.length),t=itens.reduce((s,i)=>s+i.c,0),livre=util-min*itens.length;let y=0;return itens.map(i=>{const a=min+livre*(t?i.c/t:1/itens.length),b={...i,y,a};y+=a+V;return b})}
// cauda da luz: três traços com a ponta no mesmo lugar
const CAUDA=[[26,'c'],[12,'m'],[2.5,'p']]
export function conexoes(el,{esq,dir,fluxos,vazio,sel}){
 const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return
 const chave=JSON.stringify([w,h,esq,dir,fluxos,sel]);if(el._ch===chave)return;const mesmo=el._w===w&&el._ch;el._ch=chave;el._w=w
 const E=blocos(esq,h),D=blocos(dir,h),tot=fluxos.reduce((s,f)=>s+f.c,0)||1,x0=LE+7,x1=w-LD-7,cx=(x1-x0)*.52
 const nE=E.map(e=>fluxos.filter(f=>f.e===e.k).length),nD=D.map(d=>fluxos.filter(f=>f.d===d.k).length),uE=E.map(()=>0),uD=D.map(()=>0)
 // as linhas de um bloco ficam juntas no centro dele, e não espalhadas pela altura
 const porta=(b,k,n)=>{const p=Math.min(8,(b.a-14)/Math.max(1,n));return b.y+b.a/2+(k-(n-1)/2)*p}
 const linhas=fluxos.map((f,i)=>{const a=E.findIndex(e=>e.k===f.e),b=D.findIndex(d=>d.k===f.d),y0=porta(E[a],uE[a]++,nE[a]),y1=porta(D[b],uD[b]++,nD[b]);return{f,i,y0,y1,lg:(vazio?.9:.9+Math.min(.7,f.c/tot*1.4)).toFixed(2),p:`M${x0} ${y0.toFixed(1)}C${x0+cx} ${y0.toFixed(1)} ${x1-cx} ${y1.toFixed(1)} ${x1} ${(y1+(Math.abs(y1-y0)<.4?.4:0)).toFixed(1)}`}})
 const ap=k=>sel&&sel!==k.e&&sel!==k.d?' ap':sel?' ac':''
 el.innerHTML=`<svg class="${vazio?'vz':''}" width="${w}" height="${h}"><defs><linearGradient id="cxl" gradientUnits="userSpaceOnUse" x1="${x0}" x2="${x1}" y1="0" y2="0"><stop class="g0"/><stop class="g1" offset=".5"/><stop class="g2" offset="1"/></linearGradient></defs>${linhas.map(q=>`<g class="cf${ap(q.f)}" style="--t:${(3+q.i%4*.45).toFixed(2)}s;--e:${(-(q.i*.83)%3.4).toFixed(2)}s"><path class="ha" d="${q.p}"/><path class="fi" d="${q.p}" stroke="url(#cxl)" stroke-width="${q.lg}"/>${CAUDA.map(([l,c])=>`<path class="lu0 ${c}" d="${q.p}" pathLength="100" stroke-dasharray="${l} 200" style="--l:${l}px"/>`).join('')}<circle cx="${x0}" cy="${q.y0.toFixed(1)}" r="1.9"/><circle class="fm0" cx="${x1}" cy="${q.y1.toFixed(1)}" r="1.9"/></g>`).join('')}</svg>`
 +E.map(b=>`<button class="nox${sel===b.k?' on':''}${sel&&sel!==b.k?ap({e:b.k,d:0}):''}" data-a="no:${b.k}" style="top:${b.y}px;height:${b.a}px;left:0;width:${LE}px" aria-label="${b.n}, ${b.p}%"><b>${b.p}%</b><small>${b.n}</small></button>`).join('')
 +D.map(b=>`<button class="nox${sel===b.k?' on':''}" data-a="no:${b.k}" style="top:${b.y}px;height:${b.a}px;right:0;width:${LD}px" aria-label="${b.n}, ${b.v}"><b class="n">${b.v}</b><small>${b.h||b.n}</small></button>`).join('')
 el.classList.toggle('novo',!mesmo)
}
