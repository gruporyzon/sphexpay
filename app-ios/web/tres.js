// Cartão em 3D: segue a inclinação do iPhone ou o dedo, com espessura e um reflexo que corre no metal.
import qrcode from 'qrcode-generator'
const prende=(v,m)=>Math.max(-m,Math.min(m,v))
export function cartao3d(el,escuta){
 if(el._3d||matchMedia('(prefers-reduced-motion:reduce)').matches)return;el._3d=1
 let ax=0,ay=0,x=0,y=0,dedo=null,nativo=false,t0=performance.now()
 const solta=escuta(i=>{nativo=true;if(dedo)return;ay=prende(i.x*46,20);ax=prende((i.y+.72)*34,13)})
 el.addEventListener('pointerdown',e=>{dedo={x:e.clientX,y:e.clientY};try{el.setPointerCapture(e.pointerId)}catch{/* ponteiro já solto */}})
 el.addEventListener('pointermove',e=>{if(!dedo)return;ay=prende((e.clientX-dedo.x)/5,30);ax=prende(-(e.clientY-dedo.y)/7,16)})
 const fim=()=>{dedo=null;if(!nativo)t0=performance.now()};el.addEventListener('pointerup',fim);el.addEventListener('pointercancel',fim)
 const f=t=>{if(!el.isConnected)return solta();requestAnimationFrame(f);if(document.hidden)return;if(!nativo&&!dedo){const s=(t-t0)/1e3;ay=Math.sin(s*.8)*13;ax=Math.sin(s*.55)*5}x+=(ax-x)*.11;y+=(ay-y)*.11;el.style.setProperty('--rx',x.toFixed(2)+'deg');el.style.setProperty('--ry',y.toFixed(2)+'deg');el.style.setProperty('--bx',(50-y*2.6+x).toFixed(1)+'%')};requestAnimationFrame(f)
}
/** QR Code em SVG, com espaço no meio para a marca (a correção Q recupera o que ela cobre). */
export function qr(texto){
 const q=qrcode(0,'Q');q.addData(texto);q.make();const n=q.getModuleCount(),m=Math.ceil(n*.11),a=(n-1)/2;let d=''
 for(let r=0;r<n;r++)for(let c=0;c<n;c++){if(!q.isDark(r,c)||Math.abs(r-a)<=m&&Math.abs(c-a)<=m)continue;let w=1;while(c+w<n&&q.isDark(r,c+w)&&!(Math.abs(r-a)<=m&&Math.abs(c+w-a)<=m))w++;d+=`M${c} ${r}h${w}v1h-${w}z`;c+=w-1}
 return`<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="QR Code da cobrança"><path d="${d}"/></svg>`
}
