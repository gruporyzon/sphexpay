// Abertura e espera: um cartão feito de pontos de luz gira, vira gráfico, vira moeda com o "certo" e, quando o app
// está pronto, os pontos passam pela pessoa e a tela aparece. Sem logo e sem cor de fundo.
const N=620,VOLTA=1.02
const alea=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(41)
const espalha=(l,n=N)=>Array.from({length:n},(_,i)=>l[Math.floor(i*l.length/n)])
const cartao=()=>{const p=[],w=1.5,h=.95,r=.17
 for(let i=0;i<230;i++){const t=i/230*2*(w+h);let x,y;if(t<w){x=t-w/2;y=-h/2}else if(t<w+h){x=w/2;y=t-w-h/2}else if(t<2*w+h){x=w/2-(t-w-h);y=h/2}else{x=-w/2;y=h/2-(t-2*w-h)}
  const ax=w/2-r,ay=h/2-r;if(Math.abs(x)>ax&&Math.abs(y)>ay){const a=Math.atan2(Math.abs(y)-ay,Math.abs(x)-ax);x=Math.sign(x)*(ax+Math.cos(a)*r);y=Math.sign(y)*(ay+Math.sin(a)*r)}p.push([x,y,0,1])}
 for(let j=0;j<7;j++)for(let i=0;i<9;i++)p.push([-.57+i*.031,-.2+j*.031,.03,1])
 for(let g=0;g<4;g++)for(let i=0;i<4;i++)for(let k=0;k<3;k++)p.push([-.57+g*.3+i*.06,.13+k*.012,.02,.95])
 for(let i=0;i<44;i++)p.push([-.57+i*.0135,.31,.02,.6])
 while(p.length<N)p.push([(alea()-.5)*1.42,(alea()-.5)*.86,-.02,.2]);return p}
const barras=()=>{const p=[],al=[.3,.46,.38,.62,.54,.8,1.02];al.forEach((a,b)=>{const n=Math.round(a*112);for(let i=0;i<n;i++)p.push([-.69+b*.23+(i%5-2)*.024,.5-a*(Math.floor(i/5)+.5)/Math.ceil(n/5),0,b===6?1:.34+b*.07])});for(let i=0;i<70;i++)p.push([-.76+i*.022,.55,0,.28]);return espalha(p)}
const moeda=()=>{const p=[];for(let i=0;i<300;i++){const a=i/150*Math.PI*2;p.push([Math.cos(a)*.56,Math.sin(a)*.56,i<150?.045:-.045,1])}
 for(let i=0;i<90;i++){const a=i/90*Math.PI*2;p.push([Math.cos(a)*.46,Math.sin(a)*.46,.045,.3])}
 const c=[[-.21,.02],[-.05,.18],[.24,-.16]];for(let i=0;i<150;i++){const t=(i%50)/49*1.0,k=t<.38?0:1,u=k?(t-.38)/.62:t/.38,f=(Math.floor(i/50)-1)*.024;p.push([c[k][0]+(c[k+1][0]-c[k][0])*u+f*.7,c[k][1]+(c[k+1][1]-c[k][1])*u+f*.7,.05,1])}
 return espalha(p)}
const suave=t=>t<0?0:t>1?1:t*t*t*(t*(t*6-15)+10)
export function abertura(raiz){
 raiz.innerHTML='<canvas class="ab0"></canvas><div class="ab1"></div>'
 const cv=raiz.firstElementChild,x=cv.getContext('2d'),fs=[cartao(),barras(),moeda()],calmo=matchMedia('(prefers-reduced-motion:reduce)').matches
 const pt=Array.from({length:N},()=>({a:alea()*6.283,d:1.6+alea()*2.2,z:(alea()-.5)*2.4,at:alea(),k:alea()*6.283}))
 let t0=0,fim=0,vivo=true,pausa=false,pronto=null
 const quadro=n=>{
  if(!vivo)return;requestAnimationFrame(quadro);if(pausa||document.hidden)return
  const w=raiz.clientWidth,h=raiz.clientHeight,z=2;if(!w||!h)return
  if(cv.width!==w*z||cv.height!==h*z){cv.width=w*z;cv.height=h*z}
  if(!t0)t0=n;const t=calmo?.95:(n-t0)/1e3,s=fim?(n-fim)/620:0;if(s>=1){vivo=false;x.clearRect(0,0,cv.width,cv.height);pronto?.();return}
  const c=t<.62?0:(t-.62)/VOLTA+.0001,ci=Math.floor(c),A=fs[ci%3],B=fs[(ci+1)%3],esc=Math.min(w*.4,h*.24)
  // gira de verdade: um balanço no repouso e uma volta curta na hora de trocar de forma
  const vira=suave((c-ci-.42)/.58),gy=(calmo?.4:-.5+.55*Math.sin(t*1.25))+vira*Math.PI*2*(ci%2?-1:1),gx=-.2+.1*Math.sin(t*.9)
  const cy=Math.cos(gy),sy=Math.sin(gy),cx=Math.cos(gx),sx=Math.sin(gx),ex=suave(s*1.05)
  x.setTransform(z,0,0,z,0,0);x.clearRect(0,0,w,h);x.fillStyle='#fff'
  for(let i=0;i<N;i++){const p=pt[i],a=A[i],b=B[i]
   const m=suave((c-ci-.42-p.at*.16)/.42),q=suave((t-p.at*.24)/.62),so=Math.sin(m*Math.PI)
   let X=a[0]+(b[0]-a[0])*m+Math.cos(p.k)*so*.2,Y=a[1]+(b[1]-a[1])*m+Math.sin(p.k)*so*.2,Z=a[2]+(b[2]-a[2])*m+so*Math.sin(p.k*2)*.3,l=a[3]+(b[3]-a[3])*m
   if(q<1){const f=1-q;X+=Math.cos(p.a+f*2)*p.d*f;Y+=Math.sin(p.a+f*2)*p.d*f;Z+=p.z*f;l*=q}
   const x1=X*cy+Z*sy,z1=-X*sy+Z*cy,y1=Y*cx-z1*sx;let z2=Y*sx+z1*cx
   if(ex)z2+=ex*(2.1+p.at*1.6)
   const pr=2.7/(2.7-z2);if(pr<=0||pr>26)continue
   const px=w/2+x1*esc*pr,py=h*.47+y1*esc*pr;if(px<-20||py<-20||px>w+20||py>h+20)continue
   const br=Math.max(.05,Math.min(1,l*(.86+z2*.5)*(.88+.12*Math.sin(t*5+p.k))))*(1-ex*ex),r=Math.min(4.6,(.78+l*.62)*pr*(1+ex))
   x.globalAlpha=br;x.beginPath();x.arc(px,py,r,0,6.283);x.fill()}
  x.globalAlpha=1}
 requestAnimationFrame(quadro)
 return{sai:()=>new Promise(ok=>{if(!vivo)return ok();pronto=ok;fim=performance.now();setTimeout(ok,700)}),para:v=>{pausa=v;cv.style.opacity=v?0:1},volta:()=>{fim=0;t0=0;pausa=false;cv.style.opacity=1;if(!vivo){vivo=true;requestAnimationFrame(quadro)}}}
}
