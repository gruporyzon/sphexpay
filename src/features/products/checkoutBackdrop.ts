import type {CheckoutDesign} from './checkoutService'
import {safeCheckoutUrl} from './checkoutMedia'

export type CheckoutBackdropKind='none'|'gradient'|'image'|'video'
export type CheckoutBackdropPosition='top'|'center'|'bottom'
export type CheckoutBackdrop={kind:CheckoutBackdropKind;gradient:string;url:string;poster:string;veil:number;blur:number;position:CheckoutBackdropPosition;glass:boolean}
type Tone='light'|'dark'

export const checkoutTones:Record<Tone,Pick<CheckoutDesign,'background'|'card'|'text'>>={
 light:{background:'#ffffff',card:'#ffffff',text:'#171717'},
 dark:{background:'#000000',card:'#121214',text:'#f5f5f7'}
}
// Fundos prontos. O CSS mora aqui: o checkout guarda só o identificador, nunca CSS livre.
export const checkoutGradients:{id:string;label:string;tone:Tone;css:string}[]=[
 {id:'aura',label:'Aura',tone:'dark',css:'radial-gradient(90% 60% at 82% 4%,#38b8ff 0%,#135fff 34%,transparent 70%),radial-gradient(80% 60% at 6% 96%,#1246ed 0%,#132268 42%,transparent 74%),#02040d'},
 {id:'noite',label:'Noite',tone:'dark',css:'radial-gradient(70% 55% at 50% 0%,#26304d 0%,transparent 72%),radial-gradient(60% 50% at 92% 88%,#17203a 0%,transparent 70%),#000'},
 {id:'brasa',label:'Brasa',tone:'dark',css:'radial-gradient(80% 60% at 88% 8%,#ff6a3d 0%,#a3203a 36%,transparent 70%),radial-gradient(70% 60% at 0% 100%,#4a1030 0%,transparent 70%),#0b0407'},
 {id:'mata',label:'Mata',tone:'dark',css:'radial-gradient(80% 60% at 10% 6%,#2fbf8a 0%,#0c5b4a 38%,transparent 72%),radial-gradient(70% 60% at 100% 94%,#123c4a 0%,transparent 70%),#020a08'},
 {id:'gelo',label:'Gelo',tone:'light',css:'radial-gradient(80% 60% at 88% 4%,#a9d6ff 0%,transparent 66%),radial-gradient(70% 60% at 0% 92%,#cfe0ff 0%,transparent 70%),#f4f9ff'},
 {id:'nascer',label:'Nascer do sol',tone:'light',css:'radial-gradient(80% 60% at 12% 4%,#ffd0a8 0%,transparent 66%),radial-gradient(80% 60% at 96% 90%,#ffc2d4 0%,transparent 70%),#fff7f1'}
]
export const defaultCheckoutBackdrop:CheckoutBackdrop={kind:'none',gradient:'aura',url:'',poster:'',veil:20,blur:0,position:'center',glass:true}
const between=(value:unknown,min:number,max:number,fallback:number)=>{const n=typeof value==='number'?value:NaN;return Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback}

/** Lê o que está salvo e devolve sempre valores seguros (o design vem do banco como JSON livre). */
export function readCheckoutBackdrop(design:Pick<CheckoutDesign,'backdrop'>):CheckoutBackdrop{
 const raw=design.backdrop as Partial<Record<keyof CheckoutBackdrop,unknown>>|undefined
 if(!raw||typeof raw!=='object')return {...defaultCheckoutBackdrop}
 return {
  kind:['gradient','image','video'].includes(String(raw.kind))?raw.kind as CheckoutBackdropKind:'none',
  gradient:checkoutGradients.some(g=>g.id===raw.gradient)?String(raw.gradient):defaultCheckoutBackdrop.gradient,
  url:typeof raw.url==='string'?raw.url.slice(0,4096):'',
  poster:typeof raw.poster==='string'?raw.poster.slice(0,4096):'',
  veil:between(raw.veil,0,90,defaultCheckoutBackdrop.veil),
  blur:between(raw.blur,0,30,defaultCheckoutBackdrop.blur),
  position:['top','bottom'].includes(String(raw.position))?raw.position as CheckoutBackdropPosition:'center',
  glass:raw.glass!==false
 }
}
/** Só há fundo quando existe algo para mostrar. VITE_CHECKOUT_BACKDROP=off desliga para todos. */
export function activeCheckoutBackdrop(design:Pick<CheckoutDesign,'backdrop'>):CheckoutBackdrop|null{
 if(import.meta.env.VITE_CHECKOUT_BACKDROP==='off')return null
 const backdrop=readCheckoutBackdrop(design)
 if(backdrop.kind==='none')return null
 return backdrop.kind==='gradient'||safeCheckoutUrl(backdrop.url)?backdrop:null
}
export const isDarkCheckout=(design:Pick<CheckoutDesign,'card'>)=>{
 const hex=/^#([a-f\d]{3}|[a-f\d]{6})$/i.exec(design.card)?.[1];if(!hex)return false
 const full=hex.length===3?[...hex].map(c=>c+c).join(''):hex,[r,g,b]=[0,2,4].map(i=>parseInt(full.slice(i,i+2),16))
 return (r*299+g*587+b*114)/1000<128
}
