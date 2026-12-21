// Cena do saque: a nota sai do bolso da carteira, vira um ponto de luz, viaja até o banco e o banco confirma.
const espera=t=>new Promise(r=>setTimeout(r,t)),mola='cubic-bezier(.22,1.25,.36,1)',ida='cubic-bezier(.6,0,.2,1)'
const BANCO='<svg viewBox="0 0 256 256"><path d="M24 104h208a8 8 0 0 0 4.200-14.800l-104-64a8 8 0 0 0-8.400 0l-104 64A8 8 0 0 0 24 104Zm104-62.600L203.700 88H52.300ZM56 120v64H40a8 8 0 0 0 0 16h176a8 8 0 0 0 0-16h-16v-64h-16v64h-32v-64h-16v64h-16v-64h-16v64H72v-64Zm-32 104h208a8 8 0 0 1 0 16H24a8 8 0 0 1 0-16Z"/></svg>'
export async function saqueCena(raiz,{valor,ok,toque}){
 raiz.innerHTML=`<div class="sq0"><svg class="sq-t" viewBox="0 0 320 210"><path class="f" d="M74 120C96 14 224 14 246 120"/><path class="v" pathLength="100" d="M74 120C96 14 224 14 246 120"/></svg><div class="sq-n gn"><canvas class="fl"></canvas><b class="n">${valor}</b></div><div class="sq-b"><i></i></div><div class="sq-k"><svg class="r" viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" pathLength="100"/></svg><span class="a">${BANCO}</span><span class="b">${ok}</span></div><i class="sq-p"></i></div>`
 const q=s=>raiz.querySelector(s),n=q('.sq-n'),p=q('.sq-p'),v=q('.sq-t .v'),k=q('.sq-k'),an=(e,f,o)=>e.animate(f,{fill:'both',...o}).finished.catch(()=>{})
 if(matchMedia('(prefers-reduced-motion:reduce)').matches){n.style.display=p.style.display='none';k.classList.add('ok');toque(2);return}
 toque(0);await an(n,[{transform:'translateY(46px) scale(.9)'},{transform:'translateY(-44px) rotate(-3deg) scale(1)'}],{duration:620,easing:mola});if(!n.isConnected)return
 await espera(260);toque(0)
 an(n,[{transform:'translateY(-44px) rotate(-3deg) scale(1)',borderRadius:'20px',opacity:1},{transform:'translateY(-14px) scale(.09)',borderRadius:'90px',opacity:1,offset:.9},{transform:'translateY(-14px) scale(.05)',opacity:0}],{duration:420,easing:ida})
 await espera(330);if(!n.isConnected)return
 const c=q('.sq-t .f'),tm=c.getTotalLength(),pt=Array.from({length:25},(_,i)=>{const u=c.getPointAtLength(tm*i/24);return{left:u.x/3.2+'%',top:u.y/2.1+'%',opacity:1,transform:`translate(-50%,-50%) scale(${1+.5*Math.sin(i/24*Math.PI)})`}})
 an(v,[{strokeDashoffset:100},{strokeDashoffset:0}],{duration:820,easing:ida});await an(p,pt,{duration:820,easing:ida});if(!n.isConnected)return
 an(p,[{opacity:1},{opacity:0,transform:'translate(-50%,-50%) scale(4)'}],{duration:260});k.classList.add('ok');toque(2);await espera(620)}
