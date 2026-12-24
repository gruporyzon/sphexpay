// Cena da entrada: os seis cartões da Sphex em loop. O da frente cai em direção à tela, os outros avançam e um novo nasce no fundo.
// A pilha nunca para, só desacelera entre um cartão e outro. A cor do tema fica no fundo da tela; as artes não mudam.
const L=1080,H=665,PASSO=1.75
// Medidas da pilha por posição: [largura, topo], em fração da largura da tela. -1 = já caiu; 0 = na frente; o último = nascendo no fundo.
const LAR=[1.36,.835,.627,.424,.303,.212,.16,.12],TOP=[1.02,.352,.16,.066,.029,.008,0,-.004]
const lê=(v,p)=>{const i=Math.max(0,Math.min(v.length-2,Math.floor(p+1))),t=p+1-i,a=v[Math.max(0,i-1)],b=v[i],c=v[i+1],d=v[Math.min(v.length-1,i+2)];return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))}
// Curva do vídeo: arranca, atravessa rápido e assenta sem parar de todo.
const ritmo=f=>{const s=f<.24?.5*(f/.24)**3.1:1-.5*((1-f)/.76)**4.6;return .86*s+.14*f}
export function entrada(cx,{ativa,artes}){
 const N=artes.length,calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;let t=0,ant=0
 const cs=artes.map(u=>{const c=document.createElement('canvas');c.width=L;c.height=H;c.setAttribute('aria-hidden','true');cx.append(c);const o={c,ok:false},m=new Image();m.onload=()=>{const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(m,0,0,L,H);o.ok=true};m.src=u;return o})
 const quadro=n=>{
  requestAnimationFrame(quadro);const dt=Math.min(.05,(n-(ant||n))/1e3);ant=n;if(document.hidden||!ativa())return
  const w=cx.clientWidth,h=cx.clientHeight-parseFloat(getComputedStyle(cx).paddingBottom);if(!w||!h)return;if(!calmo)t+=dt
  // a pilha inteira cabe na área livre: em tela baixa ela encolhe junto
  const u=Math.min(w,h/.9),v=t/PASSO,b=Math.floor(v),a=b+ritmo(v-b),y0=Math.max(0,(h-u*.88)/2)
  for(let i=0;i<N;i++){const p=((i-a)%N+N)%N-(((i-a)%N+N)%N>N-1?N:0),lw=lê(LAR,p)*u,ty=y0+lê(TOP,p)*u,s=cs[i].c.style
   s.transform=`translate3d(${(w-lw)/2}px,${ty}px,0) scale(${lw/L})`;s.zIndex=20-Math.floor(p)
   s.opacity=!cs[i].ok?0:p<-.14?Math.max(0,(.6+p)/.46):p>N-2?Math.max(0,N-1-p):1;s.filter=p>0?`brightness(${(1-Math.min(.42,p*.085)).toFixed(3)})`:'none'}
 };requestAnimationFrame(quadro)
}
