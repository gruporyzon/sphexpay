// Seu ano na Sphex: contas da retrospectiva, as telas em sequência e a imagem para compartilhar.
const calmo=()=>matchMedia('(prefers-reduced-motion:reduce)').matches
/** Dezembro conta o ano que termina; em janeiro ainda vale o ano que passou. */
export const anoDe=(d=new Date())=>d.getMonth()===0?d.getFullYear()-1:d.getFullYear()
export const temporada=(d=new Date())=>d.getMonth()===11||d.getMonth()===0
/** l = vendas pagas do ano: {t, c (centavos), p (produto), m (forma)}. */
export function resumeAno(l){
 if(!l.length)return null
 const dias={},hs=Array(24).fill(0),mes=Array(12).fill(0),pr={},me={};let tot=0
 for(const v of l){const d=new Date(v.t),k=new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime(),x=dias[k]??=[0,0],p=pr[v.p]??=[0,0];tot+=v.c;x[0]++;x[1]+=v.c;p[0]++;p[1]+=v.c;hs[d.getHours()]++;mes[d.getMonth()]+=v.c;me[v.m]=(me[v.m]||0)+1}
 const melhor=(o,i)=>Object.entries(o).sort((a,b)=>b[1][i]-a[1][i]||b[1][1-i]-a[1][1-i])[0],d=melhor(dias,1),p=melhor(pr,1),m=Object.entries(me).sort((a,b)=>b[1]-a[1])[0]
 return{tot,n:l.length,dia:{t:+d[0],n:d[1][0],c:d[1][1]},hora:hs.indexOf(Math.max(...hs)),mes,mesT:mes.indexOf(Math.max(...mes)),prod:{n:p[0],q:p[1][0],c:p[1][1]},met:{m:m[0],p:Math.round(m[1]/l.length*100)}}
}
/** Telas que passam sozinhas: toque à direita avança, à esquerda volta, segurar pausa. */
export function historia(raiz,{telas,titulo,fechar,aoMudar,aoFim}){
 raiz.querySelector('.an0')?.remove();const e=document.createElement('section');e.className='an0';e.setAttribute('role','dialog');e.setAttribute('aria-label','Seu ano na Sphex')
 e.innerHTML=`<i class="gav"></i><div class="an1">${telas.map(()=>'<i><u></u></i>').join('')}</div><header><b>${titulo}</b><button data-a="fimAno" aria-label="Fechar">${fechar}</button></header><div class="an2" aria-live="polite"></div>`
 raiz.append(e);const q=e.querySelector('.an2'),b=[...e.querySelectorAll('.an1 i')],T=5600;let k=-1,t0=0,gasto=0,pausa=false,r=0,x0=0,y0=0,h0=0
 const vai=i=>{if(i<0||i>=telas.length)return;k=i;gasto=0;t0=performance.now();q.innerHTML=telas[i];e.dataset.k=i;b.forEach((x,j)=>x.style.setProperty('--w',j<i?1:0));if(i===telas.length-1)b[i].style.setProperty('--w',1);aoMudar?.(i,q)}
 const anda=t=>{if(!e.isConnected)return;r=requestAnimationFrame(anda);const d=t-t0;t0=t;if(pausa||document.hidden||calmo()||k===telas.length-1)return;gasto+=Math.min(60,d);b[k].style.setProperty('--w',Math.min(1,gasto/T));if(gasto>=T)vai(k+1)}
 q.onpointerdown=v=>{if(v.target.closest('button'))return;pausa=true;x0=v.clientX;y0=v.clientY;h0=performance.now()}
 q.onpointercancel=()=>{pausa=false}
 q.onpointerup=v=>{if(!pausa)return;pausa=false;if(v.clientY-y0>90)return aoFim();const dx=v.clientX-x0;if(Math.abs(dx)>44)return vai(k+(dx<0?1:-1));if(performance.now()-h0<320){const c=e.getBoundingClientRect();vai(k+(v.clientX-c.left<c.width*.3?-1:1))}}
 vai(0);r=requestAnimationFrame(anda);requestAnimationFrame(()=>e.classList.add('on'))
 return{vai,atual:()=>k,fecha:()=>{cancelAnimationFrame(r);e.classList.remove('on');setTimeout(()=>e.remove(),420)}}
}
const imagem=s=>new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=s})
/** Imagem 1080 × 1920 (stories). Devolve só o base64 do JPEG. */
export async function arte({gaviao,cores,titulo,grande,frase,itens,site}){
 const W=1080,H=1920,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),F='-apple-system,"SF Pro Display",Figtree,system-ui,sans-serif',g=x.createRadialGradient(W/2,H*1.08,0,W/2,H*1.08,H*.92)
 x.fillStyle='#000';x.fillRect(0,0,W,H);[[0,cores[1]],[.28,cores[0]],[.56,cores[2]],[.8,'#02042e'],[1,'#000']].forEach(p=>g.addColorStop(p[0],p[0]===.8&&cores[3]?cores[3]:p[1]));x.fillStyle=g;x.fillRect(0,0,W,H)
 const i=await imagem(gaviao);if(i){const o=document.createElement('canvas'),w=1240,h=w*i.height/i.width;o.width=w;o.height=h;const y=o.getContext('2d');y.drawImage(i,0,0,w,h);y.globalCompositeOperation='destination-in';const m=y.createLinearGradient(0,0,0,h);m.addColorStop(.02,'#0000');m.addColorStop(.46,'#000');y.fillStyle=m;y.fillRect(0,0,w,h);x.globalAlpha=.42;x.drawImage(o,(W-w)/2,700);x.globalAlpha=1}
 const cabe=(t,peso,z,max)=>{do x.font=`${peso} ${z}px ${F}`;while(x.measureText(t).width>max&&(z-=3)>24);return z}
 x.textBaseline='alphabetic';x.fillStyle='#fff';if('letterSpacing'in x)x.letterSpacing='-1px';cabe('SphexPay',600,44,500);x.fillText('SphexPay',84,170)
 x.fillStyle='#ffffffc9';cabe(titulo,400,50,W-168);x.fillText(titulo,84,400);x.fillStyle='#fff';if('letterSpacing'in x)x.letterSpacing='-7px';cabe(grande,300,188,W-168);x.fillText(grande,78,580)
 if('letterSpacing'in x)x.letterSpacing='-1px';x.font=`500 56px ${F}`;let l='',y=710;for(const p of frase.split(' ')){if(x.measureText(l+p).width>W-190){x.fillText(l.trim(),84,y);y+=76;l=''}l+=p+' '}x.fillText(l.trim(),84,y)
 const w=(W-168-48)/3;itens.forEach((t,j)=>{const a=84+j*(w+24),b=1470;x.fillStyle='#00000085';x.beginPath();x.roundRect(a,b,w,196,50);x.fill();x.strokeStyle='#ffffff4d';x.lineWidth=2;x.stroke();x.fillStyle='#fff';cabe(t[0],400,64,w-64);x.fillText(t[0],a+34,b+92);x.fillStyle='#ffffffcc';cabe(t[1],400,34,w-60);x.fillText(t[1],a+34,b+148)})
 x.fillStyle='#fff';x.textAlign='center';cabe(site,500,38,900);x.fillText(site,W/2,1790);return c.toDataURL('image/jpeg',.93).split(',')[1]
}
