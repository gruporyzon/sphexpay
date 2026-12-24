// Gráfico de duas linhas (período atual × anterior), com transição suave, trecho em andamento pontilhado e leitura com o dedo.
const N=121,DIR=5,TOPO=12,BASE=26
// Curva que passa pelos pontos sem criar picos nem valores negativos que não existem.
export const curva=(v,n=N)=>{
 const k=v.length;if(k<2)return Array(n).fill(v[0]||0)
 const d=v.slice(1).map((x,i)=>x-v[i]),m=v.map((_,i)=>i===0?d[0]:i===k-1?d[k-2]:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]))
 return Array.from({length:n},(_,j)=>{const x=j/(n-1)*(k-1),i=Math.min(k-2,Math.floor(x)),t=x-i,a=t*t,b=a*t;return v[i]*(2*b-3*a+1)+m[i]*(b-2*a+t)+v[i+1]*(3*a-2*b)+m[i+1]*(b-a)})
}
// Topo do eixo em três passos redondos.
export const teto=(m,min=1)=>{const p=Math.max(m/3,min),e=10**Math.floor(Math.log10(p));return 3*e*[1,2,2.5,5,10].find(q=>q*e>=p*.985&&(q!==2.5||e>=10))}
const calmo=matchMedia('(prefers-reduced-motion:reduce)').matches
export function grafico(el,o){
 const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return
 let g=el._g
 if(!g){
  el.innerHTML='<svg><defs><linearGradient id="'+o.id+'" x1="0" x2="0" y1="0" y2="1"><stop stop-color="var(--li)" stop-opacity=".28"/><stop offset="1" stop-color="var(--li)" stop-opacity="0"/></linearGradient><clipPath id="'+o.id+'c"><rect y="-20" height="900" width="0"/></clipPath></defs><g class="gd"></g><g clip-path="url(#'+o.id+'c)"><path class="ar" fill="url(#'+o.id+')"/><path class="an"/><path class="at0"/><path class="pt"/></g><g class="lu"></g><circle class="bo0" r="3.6"/><g class="cs"><path/><circle r="4"/><circle r="5"/></g></svg><span class="dc" role="status"></span>'
  const q=s=>el.querySelector(s);g=el._g={rc:q('clipPath rect'),ar:q('.ar'),an:q('.an'),at:q('.at0'),pt:q('.pt'),bo:q('.bo0'),gd:q('.gd'),cs:q('.cs'),lu:q('.lu'),dc:q('.dc'),e:null};leitura(el,g)
 }
 g.o=o;const chave=JSON.stringify([w,h,o.v,o.ant,o.fim,o.max,o.y,o.x,o.pontos]);if(g.chave===chave)return;const novo=g.chave!==undefined&&g.w===w&&g.h===h;g.chave=chave;g.w=w;g.h=h
 // o texto do eixo encosta na margem esquerda e a linha termina na direita: o desenho preenche a largura toda
 g.gd.innerHTML=o.y.map(t=>`<text>${t}</text>`).join('');const ESQ=g.q=Math.ceil(Math.max(16,...[...g.gd.children].map(e=>e.getComputedTextLength()||0)))+9
 const X=f=>ESQ+f*(w-ESQ-DIR),Y=f=>TOPO+(1-f)*(h-TOPO-BASE);g.X=X;g.Y=Y
 g.gd.innerHTML=o.y.map((t,i)=>`<path d="M${ESQ} ${Y(i/3)}H${w-DIR}"/><text x="${ESQ-9}" y="${Y(i/3)+4}" text-anchor="end">${t}</text>`).join('')+o.x.map((t,i)=>`<text x="${i===0?Math.max(0,X(t[0])-18):X(t[0])}" y="${h-4}" text-anchor="${i===0?'start':t[0]>.97?'end':'middle'}">${t[1]}</text>`).join('')
 // poucas vendas: um ponto de luz para cada uma, na hora certa, em vez de uma linha que sobe e desce
 el.classList.toggle('pts',!!o.pontos);g.lu.innerHTML=(o.pontos||[]).map(([a,b],i)=>`<g style="--i:${i}"><path d="M${X(a).toFixed(1)} ${Y(0)}V${Y(b).toFixed(1)}"/><circle class="h" cx="${X(a).toFixed(1)}" cy="${Y(b).toFixed(1)}" r="11"/><circle cx="${X(a).toFixed(1)}" cy="${Y(b).toFixed(1)}" r="4.600"/></g>`).join('')
 const f=o.fim,n=o.v.length-1,alvo={a:curva(o.v.slice(0,f+1)).map(v=>v/o.max),b:curva(o.ant).map(v=>v/o.max),x:n?f/n:0,q:o.aberto&&f?(f-1)/f:1}
 const nasce=!g.e&&!calmo,de=g.e||{a:alvo.a.map(v=>v*.55),b:alvo.b.map(v=>v*.55),x:alvo.x,q:alvo.q}
 if(nasce){g.nt=performance.now();el.classList.add('nasce')}
 cancelAnimationFrame(g.r);const t0=performance.now(),mix=(p,q,k)=>p+(q-p)*k
 const quadro=t=>{const z=calmo||!g.o?1:Math.max(0,Math.min(1,(t-t0)/620)),k=1-(1-z)**4,r=calmo?1:Math.max(0,Math.min(1,(t-(g.nt||0))/1250)),e=g.e={a:alvo.a.map((v,i)=>mix(de.a[i],v,k)),b:alvo.b.map((v,i)=>mix(de.b[i],v,k)),x:mix(de.x,alvo.x,k),q:mix(de.q,alvo.q,k)};g.rc.setAttribute('width',r<1?ESQ+(w-ESQ)*(1-(1-r)**3):w+40);if(r>=1)el.classList.remove('nasce');pinta(g,e,w,h);if(z<1||r<1)g.r=requestAnimationFrame(quadro)}
 quadro(t0);solta(el,g)
}
const linha=(p,X,Y)=>p.map((q,i)=>(i?'L':'M')+X(q[0]).toFixed(1)+' '+Y(q[1]).toFixed(1)).join('')
const pinta=(g,e)=>{
 const {X,Y}=g,p=e.a.map((v,i)=>[i/(N-1)*e.x,v]),c=Math.max(1,Math.round(e.q*(N-1))),s=p.slice(0,c+1)
 g.an.setAttribute('d',linha(e.b.map((v,i)=>[i/(N-1),v]),X,Y));g.at.setAttribute('d',linha(s,X,Y));g.pt.setAttribute('d',c<N-1?linha(p.slice(c),X,Y):'')
 g.ar.setAttribute('d',e.x?linha(p,X,Y)+`L${X(e.x)} ${Y(0)}L${X(0)} ${Y(0)}Z`:'')
 const u=p[N-1];g.bo.setAttribute('cx',X(u[0]));g.bo.setAttribute('cy',Y(g.o?.pontos?0:u[1]))
}
const solta=(el,g)=>{el.classList.remove('le');g.j=null}
const leitura=(el,g)=>{
 const vai=e=>{const o=g.o,n=o.v.length-1,r=el.getBoundingClientRect(),j=Math.max(0,Math.min(n,Math.round((e.clientX-r.left-g.q)/(g.w-g.q-DIR)*n)));if(j===g.j)return;g.j=j;const x=g.X(n?j/n:0),[p,a,b]=g.cs.children,tem=j<=o.fim;p.setAttribute('d',`M${x} ${TOPO-4}V${g.Y(0)}`);a.setAttribute('cx',x);a.setAttribute('cy',g.Y(o.ant[j]/o.max));b.setAttribute('cx',x);b.setAttribute('cy',g.Y((tem?o.v[j]:0)/o.max));b.style.display=tem?'':'none'
  g.dc.innerHTML=o.dica(j,tem);el.classList.add('le');const l=g.dc.offsetWidth/2;g.dc.style.left=Math.max(l,Math.min(g.w-l,x))+'px';o.toque?.()}
 let ini=null
 el.addEventListener('pointerdown',e=>{ini=e;vai(e)})
 el.addEventListener('pointermove',e=>{if(ini)vai(e)})
 const fim=()=>{if(ini){ini=null;solta(el,g)}}
 el.addEventListener('pointerup',fim);el.addEventListener('pointercancel',fim);el.addEventListener('pointerleave',fim)
 el.addEventListener('touchmove',e=>{if(!ini)return;const t=e.touches[0];if(Math.abs(t.clientY-ini.clientY)>14&&Math.abs(t.clientY-ini.clientY)>Math.abs(t.clientX-ini.clientX))fim()},{passive:true})
}
