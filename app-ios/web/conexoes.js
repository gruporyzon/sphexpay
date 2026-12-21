// Conexões: de cada forma de pagamento até cada produto. A largura da faixa é o valor vendido.
// Recebe textos já limpos (sem HTML). Tocar em um bloco acende só o caminho dele.
const LB=52,V=8
const blocos=(itens,h)=>{const util=h-V*(itens.length-1),min=46,t=itens.reduce((s,i)=>s+i.c,0),livre=util-min*itens.length;let y=0;return itens.map(i=>{const a=min+livre*(t?i.c/t:1/itens.length),b={...i,y,a};y+=a+V;return b})}
export function conexoes(el,{esq,dir,fluxos,vazio,sel}){
 const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return
 const chave=JSON.stringify([w,h,esq,dir,fluxos,sel]);if(el._ch===chave)return;const mesmo=el._w===w&&el._ch;el._ch=chave;el._w=w
 const E=blocos(esq,h),D=blocos(dir,h),tot=fluxos.reduce((s,f)=>s+f.c,0)||1,x0=LB+3,x1=w-LB-3,cx=(x1-x0)*.5
 const nE=E.map(e=>fluxos.filter(f=>f.e===e.k).length),nD=D.map(d=>fluxos.filter(f=>f.d===d.k).length),uE=E.map(()=>0),uD=D.map(()=>0)
 const faixas=fluxos.map((f,i)=>{const a=E.findIndex(e=>e.k===f.e),b=D.findIndex(d=>d.k===f.d),e=E[a],d=D[b],y0=e.y+e.a*(++uE[a]-.5)/nE[a],y1=d.y+d.a*(++uD[b]-.5)/nD[b],lg=Math.max(9,Math.min(38,vazio?20:f.c/tot*110));return{f,i,lg,p:`M${x0} ${y0}C${x0+cx} ${y0} ${x1-cx} ${y1} ${x1} ${y1}`}})
 const ap=k=>sel&&sel!==k.e&&sel!==k.d?' ap':sel?' ac':''
 el.innerHTML=`<svg class="${vazio?'vz':''}" width="${w}" height="${h}"><defs><linearGradient id="cxl" gradientUnits="userSpaceOnUse" x1="${x0}" x2="${x1}" y1="0" y2="0"><stop stop-color="#fff" stop-opacity=".1"/><stop offset=".45" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity=".1"/></linearGradient></defs>${faixas.map(q=>`<path class="fa${ap(q.f)}" d="${q.p}" stroke-width="${q.lg}"/>`).join('')}${faixas.map(q=>`<path class="fi${ap(q.f)}" d="${q.p}" stroke="url(#cxl)"/>`).join('')}${faixas.map(q=>`<path class="lu0${ap(q.f)}" d="${q.p}" pathLength="100" style="--t:${3.1+q.i%4*.55}s;--e:${-(q.i*.83)%3.4}s"/>`).join('')}</svg>`
 +E.map(b=>`<button class="no${sel===b.k?' on':''}" data-a="no:${b.k}" style="top:${b.y}px;height:${b.a}px;left:0" aria-label="${b.n}, ${b.p}%">${b.p}%</button><span class="nt${ap({e:b.k,d:0})}" style="top:${b.y+b.a/2}px;left:${LB+11}px">${b.n}</span>`).join('')
 +D.map(b=>`<button class="no${sel===b.k?' on':''}" data-a="no:${b.k}" style="top:${b.y}px;height:${b.a}px;right:0" aria-label="${b.n}, ${b.v}"><i>${b.i}</i></button><span class="nt dr${ap({e:0,d:b.k})}" style="top:${b.y+b.a/2}px;right:${LB+11}px"><b class="n">${b.v}</b><small>${b.n}</small></span>`).join('')
 el.classList.toggle('novo',!mesmo)
}
