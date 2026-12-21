// Cena da entrada: cartões de vidro atravessam um feixe de luz. Antes dele são cartões; depois viram luz e somem subindo.
const N=3,PASSO=4.2
const arte=(k,cw,ch,verm,marca)=>{
 const z=2,c=document.createElement('canvas');c.width=cw*z;c.height=ch*z;const x=c.getContext('2d',{willReadFrequently:true});x.scale(z,z)
 x.beginPath();x.roundRect(0,0,cw,ch,17);x.clip()
 const tons=[verm?['#3a070b','#d3302f','#ff9a6a']:['#0713a8','#2459ff','#37c8ff'],['#0c0d12','#2b2e38','#8f96a8'],verm?['#f3d9d2','#ffffff','#ff9c86']:['#d5e1fb','#ffffff','#8fc0ff']][k]
 const g=x.createLinearGradient(0,0,cw,ch);g.addColorStop(0,tons[1]);g.addColorStop(1,tons[0]);x.fillStyle=g;x.fillRect(0,0,cw,ch)
 for(const[a,b,r,o]of[[.86,.2,.62,.95],[.18,.95,.5,.5]]){const q=x.createRadialGradient(cw*a,ch*b,0,cw*a,ch*b,cw*r);q.addColorStop(0,tons[2]);q.addColorStop(1,tons[2]+'00');x.globalAlpha=o;x.fillStyle=q;x.fillRect(0,0,cw,ch)}
 x.globalAlpha=1;x.save();x.rotate(-.42);const b=x.createLinearGradient(cw*.2,0,cw*.55,0);b.addColorStop(0,'#fff0');b.addColorStop(.5,k===2?'#ffffffb0':'#ffffff3d');b.addColorStop(1,'#fff0');x.fillStyle=b;x.fillRect(-cw,-ch,cw*3,ch*4);x.restore()
 const tinta=k===2?'#14161d':'#ffffff'
 if(marca){const m=document.createElement('canvas');m.width=marca.width;m.height=marca.height;const y=m.getContext('2d');y.drawImage(marca,0,0);y.globalCompositeOperation='source-in';y.fillStyle=tinta;y.fillRect(0,0,m.width,m.height);x.drawImage(m,18,16,21,30.5)}
 const cp=x.createLinearGradient(cw-54,18,cw-18,46);cp.addColorStop(0,'#f6ecd2');cp.addColorStop(1,'#b19a68');x.fillStyle=cp;x.beginPath();x.roundRect(cw-53,20,35,27,6);x.fill();x.strokeStyle='#5c4b2566';x.lineWidth=.8;x.beginPath();x.moveTo(cw-53,33.5);x.lineTo(cw-18,33.5);x.moveTo(cw-41,20);x.lineTo(cw-41,47);x.moveTo(cw-30,20);x.lineTo(cw-30,47);x.stroke()
 x.fillStyle=tinta;x.globalAlpha=.92;for(let i=0;i<16;i++){const px=20+i*10.2+Math.floor(i/4)*8;if(px>cw-20)break;x.beginPath();x.arc(px,ch*.66,2.5,0,7);x.fill()}
 x.globalAlpha=.75;x.font='500 12px -apple-system,system-ui,sans-serif';x.fillText('SphexPay',18,ch-17)
 x.globalAlpha=1;x.strokeStyle='#ffffff8c';x.lineWidth=1.4;x.beginPath();x.roundRect(.7,.7,cw-1.4,ch-1.4,16.4);x.stroke()
 const d=x.getImageData(0,0,c.width,c.height).data,p=[]
 for(let j=PASSO/2;j<ch;j+=PASSO)for(let i=PASSO/2;i<cw;i+=PASSO){const o=(Math.floor(j*z)*c.width+Math.floor(i*z))*4;if(d[o+3]<200)continue;const cl=v=>Math.min(255,Math.round(v*.8+62));p.push([i,j,`rgb(${cl(d[o])},${cl(d[o+1])},${cl(d[o+2])})`,Math.random(),Math.random()*6.28])}
 const r=document.createElement('canvas');r.width=c.width;r.height=c.height;const y=r.getContext('2d');y.translate(0,r.height);y.scale(1,-1);y.drawImage(c,0,0);y.setTransform(1,0,0,1,0,0);y.globalCompositeOperation='destination-in';const f=y.createLinearGradient(0,0,0,r.height*.5);f.addColorStop(0,'#0000004d');f.addColorStop(1,'#0000');y.fillStyle=f;y.fillRect(0,0,r.width,r.height)
 return{c,p,r}
}
export function entrada(cv,{ativa,vermelho,marca}){
 const x=cv.getContext('2d'),calmo=matchMedia('(prefers-reduced-motion:reduce)').matches
 let artes=null,chave='',t0=0,ant=0,brilho=0;const fag=[]
 const quadro=n=>{
  requestAnimationFrame(quadro);if(document.hidden||!ativa())return
  const w=cv.clientWidth,h=cv.clientHeight,z=2;if(!w||!h)return
  if(cv.width!==w*z||cv.height!==h*z){cv.width=w*z;cv.height=h*z}
  const cw=Math.round(Math.min(252,w*.66,h*1.02)),ch=Math.round(cw*.625),v=vermelho(),k0=[cw,v,!!marca()].join()
  if(k0!==chave){chave=k0;artes=Array.from({length:N},(_,k)=>arte(k,cw,ch,v,marca()))}
  if(!t0)t0=n;const dt=Math.min(.05,(n-(ant||n))/1e3);ant=n
  const t=calmo?3.2:(n-t0)/1e3,vao=cw+54,volta=vao*N,b=w*.5,cy=h*.45,cor=v?'255,140,104':'120,205,255'
  x.setTransform(z,0,0,z,0,0);x.clearRect(0,0,w,h);let toca=0
  for(let k=0;k<N;k++){
   const X=((k*vao+t*58)%volta+volta)%volta-cw-24;if(X>w*1.35)continue
   const a=artes[k],ang=-.045+.022*Math.sin(t*.8+k*2),dy=5*Math.sin(t*1.1+k*1.7),mx=X+cw/2,my=cy+dy,cs=Math.cos(ang),sn=Math.sin(ang)
   if(X<b){x.save();x.beginPath();x.rect(0,0,b,h);x.clip();x.translate(mx,my);x.rotate(ang)
    x.shadowColor='#000a';x.shadowBlur=26;x.shadowOffsetY=16*z;x.drawImage(a.c,-cw/2,-ch/2,cw,ch);x.shadowColor='transparent'
    const s=((t*.32+k*.37)%1)*2.6-.8,g=x.createLinearGradient(-cw/2+cw*s,-ch/2,-cw/2+cw*(s+.32),ch/2);g.addColorStop(0,'#fff0');g.addColorStop(.5,'#ffffff4a');g.addColorStop(1,'#fff0');x.beginPath();x.roundRect(-cw/2,-ch/2,cw,ch,17);x.fillStyle=g;x.fill()
    x.drawImage(a.r,-cw/2,ch/2+7,cw,ch);x.restore()}
   if(X<b&&X+cw>b)toca=1
   if(X+cw>b)for(const p of a.p){const ix=p[0]-cw/2,iy=p[1]-ch/2,wx=mx+ix*cs-iy*sn,d=wx-b;if(d<=0)continue
    const q=d/(w*.6);if(q>=1)continue;const r=q*q,px=wx+r*(p[3]*64-8),py=my+ix*sn+iy*cs+Math.sin(p[4]+t*2.2)*q*13-r*(26+p[3]*96)
    x.globalAlpha=(1-q)**1.5*(.55+.45*Math.sin(p[4]*3+t*5)*q+.35*(1-q));x.fillStyle=d<7?'#fff':p[2];const e=(2.7-1.5*q)*(d<7?1.25:1);x.fillRect(px-e/2,py-e/2,e,e)}
   x.globalAlpha=1
  }
  brilho+=((toca?1:.34)-brilho)*Math.min(1,dt*5)
  if(toca&&!calmo&&fag.length<70)for(let i=0;i<2;i++)fag.push([b,cy-ch*.46+Math.random()*ch*.92,26+Math.random()*120,-12-Math.random()*66,.5+Math.random()*.9,0])
  for(let i=fag.length;i--;){const f=fag[i];f[5]+=dt;if(f[5]>f[4]){fag.splice(i,1);continue}f[0]+=f[2]*dt;f[1]+=f[3]*dt;f[2]*=1-dt;const q=1-f[5]/f[4];x.globalAlpha=q;x.fillStyle=`rgb(${cor})`;x.fillRect(f[0],f[1],1.8*q+.5,1.8*q+.5)}
  x.globalAlpha=1;x.globalCompositeOperation='lighter'
  x.save();x.translate(b,cy);x.scale(.34,1);const g=x.createRadialGradient(0,0,0,0,0,h*.5);g.addColorStop(0,`rgba(${cor},${.62*brilho})`);g.addColorStop(1,`rgba(${cor},0)`);x.fillStyle=g;x.fillRect(-h,-h,h*2,h*2);x.restore()
  const l=x.createLinearGradient(0,cy-h*.45,0,cy+h*.45);l.addColorStop(0,'#fff0');l.addColorStop(.5,'#fff');l.addColorStop(1,'#fff0');x.fillStyle=l;const lg=1.6+2*brilho+.5*Math.sin(t*9)*brilho;x.fillRect(b-lg/2,cy-h*.45,lg,h*.9);x.globalCompositeOperation='source-over'
 };requestAnimationFrame(quadro)
}
