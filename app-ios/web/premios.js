// Premiações: vitrine 3D das placas e a cena de conquista. Só desenha; os números chegam prontos.
const calmo=matchMedia('(prefers-reduced-motion:reduce)').matches
const po=Array.from({length:12},(_,i)=>`<s style="left:${18+(i*37)%64}%;--t:${3.2+(i*7)%5*.6}s;--e:${-(i*1.37)%5}s;--v:${2+i%3}px"></s>`).join('')
// Vitrine: arraste ou toque para trocar; a do meio flutua e recebe um brilho.
export function vitrine(el,{placas,sel,pct,aoMudar,aoTocar}){
 let g=el._g
 if(!g){
  el.innerHTML=`<div class="au0"></div><svg class="pd" viewBox="0 0 300 74"><ellipse cx="150" cy="37" rx="132" ry="29"/><ellipse class="a" cx="150" cy="37" rx="132" ry="29" pathLength="100"/></svg><div class="pt0">${po}</div><div class="cf">${placas.map((p,i)=>`<button data-i="${i}" aria-label="${p.nome}"><span><img src="${p.img}" alt="" draggable="false"><i style="-webkit-mask-image:url(${p.img});mask-image:url(${p.img})"></i></span></button>`).join('')}</div>`
  g=el._g={pos:sel,alvo:sel,b:[...el.querySelectorAll('.cf button')]}
  const poe=()=>g.b.forEach((b,i)=>{const d=i-g.pos,m=Math.min(1,Math.abs(d)),s=Math.sign(d);b.style.transform=`translateX(${s*(m*112+Math.max(0,Math.abs(d)-1)*66)}px) scale(${1-m*.42}) rotateY(${-s*m*42}deg)`;b.style.zIndex=20-Math.round(Math.abs(d)*4);b.style.opacity=Math.abs(d)>2.4?0:1-m*.5;b.classList.toggle('ce',m<.5)})
  g.poe=poe
  g.vai=(i,avisa)=>{g.alvo=i;let v=0,u=performance.now();cancelAnimationFrame(g.r);const f=t=>{const h=Math.min(.032,(t-u)/1e3);u=t;v+=(170*(i-g.pos)-19*v)*h;g.pos+=v*h;if(calmo||Math.abs(i-g.pos)<.002&&Math.abs(v)<.02)g.pos=i;else g.r=requestAnimationFrame(f);poe()};f(u);if(avisa)g.o.aoMudar(i)}
  let x0=null,p0=0,mexeu=false,ul=sel
  el.addEventListener('pointerdown',e=>{x0=e.clientX;p0=g.pos;mexeu=false;ul=Math.round(g.pos);cancelAnimationFrame(g.r)})
  el.addEventListener('pointermove',e=>{if(x0===null)return;const d=e.clientX-x0;if(!mexeu&&Math.abs(d)<7)return;if(!mexeu){mexeu=true;try{el.setPointerCapture(e.pointerId)}catch{/* ponteiro já solto */}}g.pos=Math.max(-.35,Math.min(placas.length-.65,p0-d/118));poe();const k=Math.max(0,Math.min(placas.length-1,Math.round(g.pos)));if(k!==ul){ul=k;g.o.aoMudar(k)}})
  const fim=e=>{if(x0===null)return;x0=null;if(mexeu)return g.vai(ul);const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('.cf button');const i=b?+b.dataset.i:g.alvo;if(i===g.alvo){g.vai(i);if(b&&e.type==='pointerup')g.o.aoTocar(i)}else g.vai(i,true)}
  el.addEventListener('pointerup',fim);el.addEventListener('pointercancel',fim)
  poe()
 }
 g.o={aoMudar,aoTocar};el.style.setProperty('--br',placas[sel].cor);el.querySelector('.pd .a').style.strokeDasharray=`${Math.max(pct,.01)} 100`
 g.b.forEach((b,i)=>{b.classList.toggle('ok',placas[i].ok);b.setAttribute('aria-pressed',i===sel)})
 if(sel!==g.alvo)g.vai(sel)
}
const papel=(c,cor)=>{
 const x=c.getContext('2d'),z=Math.min(2,devicePixelRatio),w=c.clientWidth,h=c.clientHeight;c.width=w*z;c.height=h*z;x.scale(z,z)
 const cs=[cor,'#ffffff','#ffd978',cor,'#9fd0ff'],p=Array.from({length:130},(_,i)=>{const a=-Math.PI/2+(Math.random()-.5)*2.5,v=260+Math.random()*560;return{x:w/2,y:h*.4,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:Math.random()*6,vr:(Math.random()-.5)*12,t:3+Math.random()*5,c:cs[i%5],f:i%4}})
 let u=performance.now();const t0=u,f=t=>{if(!c.isConnected)return;const d=Math.min(.033,(t-u)/1e3);u=t;x.clearRect(0,0,w,h);const vida=(t-t0)/1e3;for(const q of p){q.vx*=1-1.5*d;q.vy+=(520-q.vy*1.3)*d;q.x+=q.vx*d+Math.sin(vida*3+q.r)*.5;q.y+=q.vy*d;q.r+=q.vr*d;x.save();x.globalAlpha=Math.max(0,Math.min(1,(4.4-vida)/1.2));x.translate(q.x,q.y);x.rotate(q.r);x.fillStyle=q.c;if(q.f)x.fillRect(-q.t/2,-q.t*Math.abs(Math.cos(q.r*1.7)),q.t,q.t*1.9*Math.abs(Math.cos(q.r*1.7))+.6);else{x.beginPath();x.arc(0,0,q.t/2.4,0,7);x.fill()}x.restore()}if(vida<4.4)requestAnimationFrame(f)};requestAnimationFrame(f)
}
// Cena de conquista: a placa sobe girando, pousa com um clarão e solta confete.
export function conquista(raiz,{img,cor,nome,texto,selo,botoes,pousou,cartao}){
 raiz.querySelector('.cq')?.remove();const e=document.createElement('section');e.className='cq';e.setAttribute('role','dialog');e.setAttribute('aria-label','Placa conquistada');e.style.setProperty('--br',cor)
 e.innerHTML=`<div class="ra"></div><i class="on0"></i><i class="on0" style="--d:.16s"></i><i class="on0" style="--d:.32s"></i><div class="cp1"><img src="${img}" alt="${nome}"><i style="-webkit-mask-image:url(${img});mask-image:url(${img})"></i></div>${cartao?`<div class="cp4"><img src="${cartao.img}" alt=""><i style="-webkit-mask-image:url(${cartao.img});mask-image:url(${cartao.img})"></i></div>`:''}<i class="cl"></i><canvas></canvas><div class="tx0">${selo?`<span class="tg">${selo}</span>`:''}<small>Placa conquistada</small><h1>${[...nome].map((l,i)=>l===' '?'&nbsp;':`<span style="--i:${i}">${l}</span>`).join('')}</h1><p>${texto}</p></div><div class="bb0">${botoes}</div>`
 raiz.append(e);requestAnimationFrame(()=>e.classList.add('on'))
 setTimeout(()=>{if(!e.isConnected)return;pousou?.();if(!calmo)papel(e.querySelector('canvas'),cor)},calmo?80:1250)
 // a placa gira e vira o cartão que ela libera
 if(cartao)setTimeout(()=>{if(!e.isConnected)return;e.classList.add('c2');cartao.virou?.();setTimeout(()=>{if(!e.isConnected)return;const t=e.querySelector('.tx0');t.classList.add('tr');t.querySelector('small').textContent=cartao.texto;t.querySelector('h1').textContent=cartao.nome},calmo?0:330)},calmo?1600:4200)
 return()=>{e.classList.remove('on');setTimeout(()=>e.remove(),420)}
}
// Recorde do dia: o número sobe do recorde antigo até o novo e, na chegada, o clarão e o confete.
export function cenaRecorde(raiz,{cor,de,ate,mostra,texto,selo,botoes,chegou}){
 raiz.querySelector('.cq')?.remove();const e=document.createElement('section');e.className='cq rcd';e.setAttribute('role','dialog');e.setAttribute('aria-label','Recorde do dia');e.style.setProperty('--br',cor)
 e.innerHTML=`<div class="ra"></div><i class="on0"></i><i class="on0" style="--d:.16s"></i><i class="on0" style="--d:.32s"></i><i class="cl"></i><canvas></canvas><div class="rc9">${selo?`<span class="tg">${selo}</span>`:''}<small>Novo recorde</small><h1 class="n cb0">${mostra(de)}</h1><p>${texto}</p></div><div class="bb0">${botoes}</div>`
 raiz.append(e);requestAnimationFrame(()=>e.classList.add('on'));const h=e.querySelector('h1'),fim=()=>{if(!e.isConnected)return;h.textContent=mostra(ate);h.classList.add('ok');chegou?.();if(!calmo)papel(e.querySelector('canvas'),cor)}
 if(calmo)setTimeout(fim,80);else{const t0=performance.now()+260,f=t=>{if(!e.isConnected)return;const k=Math.max(0,Math.min(1,(t-t0)/950));h.textContent=mostra(Math.round(de+(ate-de)*(1-(1-k)**3)));if(k<1)requestAnimationFrame(f);else fim()};requestAnimationFrame(f)}
 return()=>{e.classList.remove('on');setTimeout(()=>e.remove(),420)}
}
