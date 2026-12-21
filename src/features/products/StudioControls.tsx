import {useId,useState} from 'react'
import type {ReactNode} from 'react'
import {translate as uiText} from '../../i18n'
import {useAppLocale} from '../../i18n/localeStore'
import {Input,Select} from '../../components/ui'
import {GlassSelect} from '../../components/liquid/GlassSelect'

type Option<V extends string>={value:V;label:string}
/** Seletor do próprio app; no visual clássico (sem o painel Liquid) volta ao campo comum. */
export function StudioSelect<V extends string>({label,value,options,onChange}:{label:string;value:V;options:readonly Option<V>[];onChange:(value:V)=>void}){
 useAppLocale(state=>state.locale)
 const translated=options.map(o=>({...o,label:uiText(o.label)}))
 if(document.documentElement.hasAttribute('data-spx-lm'))return <GlassSelect className="studio-glass-select" label={uiText(label)} value={value} options={translated} onChange={onChange}/>
 return <Select aria-label={uiText(label)} value={value} onChange={e=>onChange(e.target.value as V)}>{translated.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</Select>
}
export function StudioSegments<V extends string>({label,value,options,onChange}:{label:string;value:V;options:readonly (Option<V>&{icon?:ReactNode})[];onChange:(value:V)=>void}){
 useAppLocale(state=>state.locale)
 const index=Math.max(0,options.findIndex(o=>o.value===value))
 return <div className="studio-segments" role="radiogroup" aria-label={uiText(label)} style={{'--n':options.length,'--i':index} as React.CSSProperties}><i aria-hidden="true"/>{options.map(o=><button type="button" role="radio" aria-checked={o.value===value} key={o.value} onClick={()=>{navigator.vibrate?.(8);onChange(o.value)}}>{o.icon}<span>{uiText(o.label)}</span></button>)}</div>
}
export function StudioSlider({label,value,min,max,unit='',onChange}:{label:string;value:number;min:number;max:number;unit?:string;onChange:(value:number)=>void}){
 useAppLocale(state=>state.locale)
 return <label className="studio-slider"><span>{uiText(label)}<b>{value}{unit}</b></span><input type="range" min={min} max={max} value={value} style={{'--p':`${(value-min)/(max-min)*100}%`} as React.CSSProperties} onChange={e=>onChange(Number(e.target.value))}/></label>
}

const hexOk=(value:string)=>/^#[a-f\d]{6}$/i.test(value)
function toHsl(hex:string):[number,number,number]{
 const full=/^#[a-f\d]{3}$/i.test(hex)?'#'+[...hex.slice(1)].map(c=>c+c).join(''):hex;if(!hexOk(full))return [210,100,50]
 const [r,g,b]=[1,3,5].map(i=>parseInt(full.slice(i,i+2),16)/255),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2
 const h=!d?0:max===r?((g-b)/d+6)%6:max===g?(b-r)/d+2:(r-g)/d+4,s=!d?0:d/(1-Math.abs(2*l-1))
 return [Math.round(h*60),Math.round(s*100),Math.round(l*100)]
}
export function hslToHex(h:number,s:number,l:number){const a=s/100*Math.min(l/100,1-l/100),f=(n:number)=>{const k=(n+h/30)%12;return Math.round(255*(l/100-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')};return `#${f(0)}${f(8)}${f(4)}`}
const swatches=['#0080ff','#5e5ce6','#ff375f','#ff9f0a','#30d158','#000000','#ffffff']
/** Escolha de cor própria do app, sem a janela de cores do sistema. */
export function StudioColor({label,value,onChange}:{label:string;value:string;onChange:(value:string)=>void}){
 useAppLocale(state=>state.locale)
 const id=useId(),[open,setOpen]=useState(false),[tone,setTone]=useState(()=>toHsl(value)),name=uiText(label)
 // Guarda matiz e intensidade: preto e branco não têm matiz e os controles pulariam sozinhos.
 const [h,s,l]=open&&hslToHex(...tone)===value.toLowerCase()?tone:toHsl(value)
 const set=(next:[number,number,number])=>{setTone(next);onChange(hslToHex(...next))}
 return <div className={`studio-color ${open?'open':''}`}><div className="studio-color-row"><button type="button" aria-expanded={open} aria-controls={id} aria-label={`${uiText('Escolher cor')}: ${name}`} onClick={()=>{setTone(toHsl(value));setOpen(x=>!x)}}><i style={{background:value}}/><span>{name}</span></button><Input aria-label={`${name} (hex)`} value={value} maxLength={7} spellCheck={false} onChange={e=>onChange(e.target.value)}/></div>
  {open&&<div className="studio-color-editor" id={id}><div className="studio-swatches">{swatches.map(c=><button type="button" key={c} aria-label={c} aria-pressed={c===value.toLowerCase()} style={{background:c}} onClick={()=>onChange(c)}/>)}</div>
   <input type="range" min="0" max="359" value={h} aria-label={`${name}: ${uiText('Matiz')}`} style={{'--track':'linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)'} as React.CSSProperties} onChange={e=>set([Number(e.target.value),s||80,l===0||l===100?50:l])}/>
   <input type="range" min="0" max="100" value={s} aria-label={`${name}: ${uiText('Intensidade')}`} style={{'--track':`linear-gradient(90deg,${hslToHex(h,0,l)},${hslToHex(h,100,l)})`} as React.CSSProperties} onChange={e=>set([h,Number(e.target.value),l])}/>
   <input type="range" min="0" max="100" value={l} aria-label={`${name}: ${uiText('Luminosidade')}`} style={{'--track':`linear-gradient(90deg,#000,${hslToHex(h,s,50)},#fff)`} as React.CSSProperties} onChange={e=>set([h,s,Number(e.target.value)])}/>
  </div>}</div>
}
