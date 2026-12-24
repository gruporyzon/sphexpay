// Cena da entrada: pilha de cartões em loop. O da frente cai em direção à tela, os outros avançam e um novo nasce no fundo.
// As artes nascem nas cores do tema escolhido; a pilha nunca para, só desacelera entre um cartão e outro.
const L=680,H=425,N=7,PASSO=1.55
const rgb=(c,o=1)=>`rgba(${c.join()},${o})`,mix=(a,b,k)=>a.map((v,i)=>Math.round(v+(b[i]-v)*k)),BR=[255,255,255],PR=[4,5,9]
const tela=()=>{const c=document.createElement('canvas');c.width=L;c.height=H;return[c,c.getContext('2d')]}
const banho=(x,a,b,luzes)=>{const g=x.createLinearGradient(0,0,L,H);g.addColorStop(0,rgb(a));g.addColorStop(1,rgb(b));x.fillStyle=g;x.fillRect(0,0,L,H)
 for(const[px,py,r,c,o]of luzes){const q=x.createRadialGradient(L*px,H*py,0,L*px,H*py,L*r);q.addColorStop(0,rgb(c,o));q.addColorStop(1,rgb(c,0));x.fillStyle=q;x.fillRect(0,0,L,H)}}
const ave=(x,m,cor,cx,cy,h)=>{if(!m)return;const w=h*m.width/m.height,t=document.createElement('canvas');t.width=Math.ceil(w);t.height=Math.ceil(h);const y=t.getContext('2d');y.drawImage(m,0,0,w,h);y.globalCompositeOperation='source-in';y.fillStyle=cor;y.fillRect(0,0,w,h);x.drawImage(t,cx-w/2,cy-h/2)}
const letra=(x,t,px,py,tam,cor,peso=500,al='left')=>{x.font=`${peso} ${tam}px -apple-system,"SF Pro Display",Figtree,system-ui,sans-serif`;if('letterSpacing'in x)x.letterSpacing=(-tam*.045)+'px';x.textAlign=al;x.textBaseline='alphabetic';x.fillStyle=cor;x.fillText(t,px,py)}
const chip=(x,px,py)=>{const g=x.createLinearGradient(px,py,px+86,py+66);g.addColorStop(0,'#f6ecd2');g.addColorStop(1,'#b19a68');x.fillStyle=g;x.beginPath();x.roundRect(px,py,86,66,14);x.fill();x.strokeStyle='#5c4b2580';x.lineWidth=2;x.beginPath();for(const[a,b,c,d]of[[0,33,86,33],[29,0,29,66],[57,0,57,66]]){x.moveTo(px+a,py+b);x.lineTo(px+c,py+d)}x.stroke()}
const ARTES=[
 (x,[e,m,l],mk)=>{banho(x,m,e,[[.86,.12,.62,l,.95],[.1,1,.5,l,.45]]);ave(x,mk,'#fff',74,84,82);chip(x,L-140,50);x.fillStyle='#fff';for(let i=0;i<16;i++){x.beginPath();x.arc(56+i*29+Math.floor(i/4)*24,268,6.4,0,7);x.fill()}letra(x,'SphexPay',48,H-46,37,'#fff')},
 (x,_,__,im)=>im.black&&x.drawImage(im.black,0,0,L,H),
 (x,[,m,l],mk)=>{banho(x,mix(m,l,.16),m,[]);ave(x,mk,'#fff',L/2,H/2,300)},
 (x,_,__,im)=>im.platinum&&x.drawImage(im.platinum,0,0,L,H),
 (x,[e,m,l],mk)=>{banho(x,mix(e,m,.42),mix(e,PR,.4),[[.2,.1,.6,m,.6]]);x.lineWidth=2.6;for(let i=0;i<13;i++){x.strokeStyle=rgb(l,.95-i*.066);x.beginPath();x.arc(L*.98,H*1.04,70+i*46,0,7);x.stroke()}ave(x,mk,'#fff',74,84,82);letra(x,'SphexPay',48,H-46,37,'#fff')},
 (x,[e,m,l])=>{banho(x,mix(l,BR,.78),mix(l,BR,.5),[]);letra(x,'SphexPay',L/2,H/2+44,134,rgb(mix(e,m,.35)),560,'center')},
 (x,[e,m,l],mk)=>{banho(x,PR,mix(e,PR,.55),[]);x.save();x.filter='none';for(let k=0;k<44;k++){const f=k/43,g=x.createLinearGradient(0,0,L,0);g.addColorStop(0,rgb(m,0));g.addColorStop(.5,rgb(mix(m,l,f),.16+.62*f*f));g.addColorStop(1,rgb(l,.05));x.strokeStyle=g;x.lineWidth=2;x.beginPath();for(let i=0;i<=68;i++){const u=i/68,y=H*(.52+.26*Math.sin(u*5.6+f*1.25)*(1-.62*f)+.15*(f-.5));i?x.lineTo(u*L,y):x.moveTo(u*L,y)}x.stroke()}x.restore();ave(x,mk,'#fff',L-74,84,82)}
]
// Medidas da pilha por posição: [largura, topo], em fração da largura da tela. -1 = já caiu; 0 = na frente; 6 = nascendo no fundo.
const LAR=[1.36,.835,.627,.424,.303,.212,.16,.12],TOP=[1.02,.352,.16,.066,.029,.008,0,-.004]
const lê=(v,p)=>{const i=Math.max(0,Math.min(v.length-2,Math.floor(p+1))),t=p+1-i,a=v[Math.max(0,i-1)],b=v[i],c=v[i+1],d=v[Math.min(v.length-1,i+2)];return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))}
// Curva do vídeo: arranca, atravessa rápido e assenta sem parar de todo.
const ritmo=f=>{const s=f<.24?.5*(f/.24)**3.1:1-.5*((1-f)/.76)**4.6;return .86*s+.14*f}
export function entrada(cx,{ativa,cores,marca,imagens}){
 const calmo=matchMedia('(prefers-reduced-motion:reduce)').matches,cs=Array.from({length:N},()=>{const[c,x]=tela();c.setAttribute('aria-hidden','true');cx.append(c);return{c,x}})
 let chave='',t=0,ant=0
 const pinta=()=>{const c=cores(),m=marca(),im=imagens(),k=[c.join('|'),!!m,!!im.black,!!im.platinum].join();if(k===chave)return;chave=k
  cs.forEach(({x},i)=>{x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,L,H);x.save();x.beginPath();x.roundRect(0,0,L,H,34);x.clip();ARTES[i](x,c,m,im);x.restore();x.strokeStyle='#ffffff5c';x.lineWidth=2;x.beginPath();x.roundRect(1,1,L-2,H-2,33);x.stroke()})}
 const quadro=n=>{
  requestAnimationFrame(quadro);const dt=Math.min(.05,(n-(ant||n))/1e3);ant=n;if(document.hidden||!ativa())return
  const w=cx.clientWidth,h=cx.clientHeight-parseFloat(getComputedStyle(cx).paddingBottom);if(!w||!h)return;pinta();if(!calmo)t+=dt
  // a pilha inteira cabe na área livre: em tela baixa ela encolhe junto
  const u=Math.min(w,h/.9),v=t/PASSO,b=Math.floor(v),a=b+ritmo(v-b),y0=Math.max(0,(h-u*.88)/2)
  for(let i=0;i<N;i++){const p=((i-a)%N+N)%N-(((i-a)%N+N)%N>N-1?N:0),lw=lê(LAR,p)*u,ty=y0+lê(TOP,p)*u,s=cs[i].c.style
   s.transform=`translate3d(${(w-lw)/2}px,${ty}px,0) scale(${lw/L})`;s.zIndex=20-Math.floor(p)
   s.opacity=p<-.3?Math.max(0,(.8+p)/.5):p>N-2?Math.max(0,N-1-p):1;s.filter=p>0?`brightness(${(1-Math.min(.42,p*.085)).toFixed(3)})`:'none'}
 };requestAnimationFrame(quadro)
}
