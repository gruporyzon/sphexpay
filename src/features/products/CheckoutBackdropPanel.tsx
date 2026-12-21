import {useEffect,useRef,useState} from 'react'
import {Check,Image as ImageIcon,LoaderCircle,Moon,Sun,Upload,Video,X} from 'lucide-react'
import {T,translate as uiText} from '../../i18n'
import {Input} from '../../components/ui'
import type {CheckoutDesign} from './checkoutService'
import {checkoutGradients,checkoutTones,isDarkCheckout,readCheckoutBackdrop} from './checkoutBackdrop'
import type {CheckoutBackdrop,CheckoutBackdropKind} from './checkoutBackdrop'
import {checkoutImageAccept,safeCheckoutUrl,uploadCheckoutMedia} from './checkoutMedia'
import {StudioSegments,StudioSlider} from './StudioControls'

export function CheckoutBackdropPanel({value,set,sellerId,checkoutId,productImage,onBusy}:{value:CheckoutDesign;set:(design:CheckoutDesign)=>void;sellerId:string;checkoutId:string;productImage?:string|null;onBusy:(busy:boolean)=>void}){
 const backdrop=readCheckoutBackdrop(value),[busy,setBusy]=useState(false),[error,setError]=useState(''),alive=useRef(true),latest=useRef({value,set}),busyRef=useRef(onBusy)
 latest.current={value,set};busyRef.current=onBusy
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;busyRef.current(false)}},[])
 const patch=(next:Partial<CheckoutBackdrop>,colors:Partial<CheckoutDesign>={})=>{const now=latest.current;now.set({...now.value,...colors,backdrop:{...readCheckoutBackdrop(now.value),...next}})}
 const change=(kind:CheckoutBackdropKind)=>{setError('');if(kind===backdrop.kind)return
  if(kind==='gradient')patch({kind},checkoutTones[checkoutGradients.find(g=>g.id===backdrop.gradient)!.tone])
  else patch({kind,...(kind==='image'||kind==='video'?{url:'',poster:''}:{})})}
 const upload=async(file?:File)=>{if(!file||busy)return;const wanted=backdrop.kind;setError('');setBusy(true);onBusy(true)
  try{if(!file.type.startsWith(`${wanted}/`))throw new Error(wanted==='video'?'Escolha um vídeo MP4 ou WebM.':'Escolha uma foto ou um GIF.')
   const result=await uploadCheckoutMedia(sellerId,checkoutId,file);if(alive.current)patch({kind:wanted,url:result.url,poster:''})
  }catch(e){if(alive.current)setError(e instanceof Error?e.message:'Falha no envio.')}finally{if(alive.current)setBusy(false);busyRef.current(false)}}
 const media=backdrop.kind==='image'||backdrop.kind==='video',url=safeCheckoutUrl(backdrop.url),photo=safeCheckoutUrl(productImage)
 return <div className="studio-form studio-backdrop"><h3><T>Fundo do checkout</T></h3>
  <StudioSegments label="Tipo de fundo" value={backdrop.kind} onChange={change} options={[{value:'none',label:'Cor'},{value:'gradient',label:'Degradê'},{value:'image',label:'Foto'},{value:'video',label:'Vídeo'}]}/>
  {backdrop.kind==='none'&&<p className="muted"><T>Fundo liso, na cor escolhida em Design. Toque em Degradê, Foto ou Vídeo para dar vida ao checkout.</T></p>}
  {backdrop.kind==='gradient'&&<div className="studio-gradients" role="radiogroup" aria-label={uiText('Degradês prontos')}>{checkoutGradients.map(g=><button type="button" role="radio" aria-checked={g.id===backdrop.gradient} key={g.id} onClick={()=>patch({gradient:g.id},checkoutTones[g.tone])}><i style={{background:g.css}}>{g.id===backdrop.gradient&&<Check/>}</i><span>{uiText(g.label)}</span></button>)}</div>}
  {media&&<>
   <label className={`studio-drop ${busy?'busy':''} ${url?'filled':''}`}>{url&&(backdrop.kind==='video'?<video src={url} muted playsInline preload="metadata"/>:<img src={url} alt=""/>)}<span>{busy?<LoaderCircle className="spin"/>:url?<Upload/>:backdrop.kind==='video'?<Video/>:<ImageIcon/>}<b>{uiText(busy?'Enviando…':url?'Trocar arquivo':backdrop.kind==='video'?'Enviar vídeo':'Enviar foto ou GIF')}</b><small>{uiText(backdrop.kind==='video'?'MP4 ou WebM até 25 MB, sem som':'JPG, PNG, WebP até 5 MB ou GIF até 8 MB')}</small></span><input type="file" aria-label={uiText('Arquivo de fundo')} accept={backdrop.kind==='video'?'video/mp4,video/webm':checkoutImageAccept} disabled={busy} onChange={e=>{const file=e.target.files?.[0];e.target.value='';void upload(file)}}/></label>
   <div className="studio-chip-row">{backdrop.kind==='image'&&photo&&photo!==url&&<button type="button" onClick={()=>patch({url:photo})}><ImageIcon/><T>Usar foto do produto</T></button>}{backdrop.url&&<button type="button" onClick={()=>patch({url:'',poster:''})}><X/><T>Remover</T></button>}</div>
   <label><span><T>Ou cole um link HTTPS</T></span><Input type="url" value={backdrop.url} placeholder={backdrop.kind==='video'?'https://.../video.mp4':'https://.../fundo.jpg'} onChange={e=>patch({url:e.target.value})}/></label>
   {backdrop.url&&!url&&<p className="co-property-error" role="alert"><T>Informe uma URL HTTPS válida.</T></p>}
  </>}
  {error&&<p className="co-property-error" role="alert">{uiText(error)}</p>}
  {backdrop.kind!=='none'&&<>
   <div className="studio-field"><span><T>Cartões e textos</T></span><StudioSegments label="Cartões e textos" value={isDarkCheckout(value)?'dark':'light'} onChange={tone=>patch({},checkoutTones[tone])} options={[{value:'light',label:'Claro',icon:<Sun/>},{value:'dark',label:'Escuro',icon:<Moon/>}]}/></div>
   {media&&<><StudioSlider label="Suavizar imagem" value={backdrop.veil} min={0} max={90} unit="%" onChange={veil=>patch({veil})}/><StudioSlider label="Desfoque" value={backdrop.blur} min={0} max={30} unit="px" onChange={blur=>patch({blur})}/>
   <div className="studio-field"><span><T>Enquadrar por</T></span><StudioSegments label="Enquadrar por" value={backdrop.position} onChange={position=>patch({position})} options={[{value:'top',label:'Topo'},{value:'center',label:'Centro'},{value:'bottom',label:'Base'}]}/></div></>}
   <label className="pv2-switch"><span><T>Cartões de vidro</T></span><input type="checkbox" checked={backdrop.glass} onChange={e=>patch({glass:e.target.checked})}/><i/></label>
  </>}
 </div>
}
