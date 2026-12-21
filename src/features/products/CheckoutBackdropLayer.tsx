import {useEffect,useRef,useState} from 'react'
import type {CSSProperties} from 'react'
import {checkoutGradients} from './checkoutBackdrop'
import type {CheckoutBackdrop} from './checkoutBackdrop'
import {safeCheckoutUrl} from './checkoutMedia'

export function CheckoutBackdropLayer({backdrop}:{backdrop:CheckoutBackdrop}){
 const url=safeCheckoutUrl(backdrop.url),poster=safeCheckoutUrl(backdrop.poster),[failed,setFailed]=useState(''),video=useRef<HTMLVideoElement>(null)
 const still=typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches
 // O iPhone só toca sozinho se o vídeo estiver mudo de verdade no momento do play.
 useEffect(()=>{const node=video.current;if(!node||still)return;node.muted=true;void node.play?.()?.catch(()=>{/* Economia de bateria: fica o primeiro quadro. */})},[url,still])
 const style:CSSProperties={objectPosition:`center ${backdrop.position}`,filter:backdrop.blur?`blur(${backdrop.blur}px)`:undefined,transform:backdrop.blur?`scale(${1+backdrop.blur/200})`:undefined}
 return <div className="co-backdrop" data-kind={backdrop.kind} aria-hidden="true"><div className="co-backdrop-stage">
  {backdrop.kind==='gradient'?<div className="co-backdrop-gradient" style={{background:checkoutGradients.find(g=>g.id===backdrop.gradient)?.css}}/>
   :!url||failed===url?null
   :backdrop.kind==='video'?<video ref={video} key={url} src={url} poster={poster||undefined} muted loop playsInline autoPlay={!still} preload="metadata" tabIndex={-1} style={style} onError={()=>setFailed(url)}/>
   :<img key={url} src={url} alt="" decoding="async" style={style} onError={()=>setFailed(url)}/>}
  {backdrop.kind!=='gradient'&&<div className="co-backdrop-veil" style={{opacity:backdrop.veil/100}}/>}
 </div></div>
}
