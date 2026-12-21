import {T} from '../../i18n'
import {useEffect,useRef,useState} from 'react'
import {ImagePlus,Upload,Video,LoaderCircle} from 'lucide-react'
import type {CheckoutBlock} from './checkoutService'
import {StudioSelect} from './StudioControls'
import {checkoutImageAccept,checkoutMediaAccept,safeCheckoutUrl,uploadCheckoutMedia} from './checkoutMedia'

export function CheckoutMediaProperties({block,sellerId,checkoutId,update,onBusy}:{block:CheckoutBlock;sellerId:string;checkoutId:string;update:(props:Record<string,unknown>)=>void;onBusy:(busy:boolean)=>void}){
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),alive=useRef(true),updateRef=useRef(update),busyRef=useRef(onBusy)
 updateRef.current=update;busyRef.current=onBusy
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;busyRef.current(false)}},[])
 const video=block.type==='video'||block.props.mediaKind==='video',p=block.props
 const upload=async(file:File|undefined,poster=false)=>{if(!file||busy)return;setError('');setBusy(true);onBusy(true);try{if((poster||block.type==='image'||block.type==='logo')&&!file.type.startsWith('image/'))throw new Error('Escolha uma imagem para a capa.');if(block.type==='video'&&!poster&&!file.type.startsWith('video/'))throw new Error('Escolha um vídeo MP4 ou WebM.');const result=await uploadCheckoutMedia(sellerId,checkoutId,file);if(alive.current)updateRef.current(poster?{poster:result.url}:{url:result.url,mediaKind:result.kind})}catch(e){if(alive.current)setError(e instanceof Error?e.message:'Falha no envio.')}finally{if(alive.current)setBusy(false);busyRef.current(false)}}
 const urlError=String(p.url||'')&&!safeCheckoutUrl(p.url)
 return <div className="co-media-properties">
  {block.type==='banner'&&<div className="studio-field"><span><T>Tipo de banner</T></span><StudioSelect label="Tipo de banner" value={video?'video':'image'} onChange={mediaKind=>update({mediaKind,url:'',poster:''})} options={[{value:'image',label:'Imagem'},{value:'video',label:'Vídeo'}]}/></div>}
  <label className={`co-upload ${busy?'busy':''}`}>{busy?<LoaderCircle className="spin"/>:video?<Video/>:<ImagePlus/>}<b><T>{busy?'Enviando mídia…':'Enviar arquivo'}</T></b><span><T>Imagens até 5 MB · MP4 / WebM até 25 MB</T></span><input type="file" accept={block.type==='image'||block.type==='logo'?checkoutImageAccept:block.type==='video'?'video/mp4,video/webm':checkoutMediaAccept} disabled={busy} onChange={e=>{const file=e.target.files?.[0];e.target.value='';void upload(file)}}/><Upload/></label>
  <label><T>Ou use uma URL HTTPS</T><input className="input" type="url" placeholder={video?'https://.../video.mp4':'https://.../banner.jpg'} value={String(p.url||'')} onChange={e=>update({url:e.target.value})}/></label>
  {urlError&&<p role="alert" className="co-property-error"><T>Informe uma URL HTTPS válida.</T></p>}
  {video&&<><p className="muted"><T>Use um link direto de MP4/WebM. Links de páginas do YouTube não são arquivos de vídeo.</T></p><label><T>Imagem de capa (opcional)</T><input className="input" type="url" value={String(p.poster||'')} onChange={e=>update({poster:e.target.value})}/></label><label className="co-poster-upload"><T>Enviar capa</T><input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>{const file=e.target.files?.[0];e.target.value='';void upload(file,true)}}/></label><label className="pv2-switch"><span><T>Reproduzir automaticamente sem som</T></span><input type="checkbox" checked={Boolean(p.autoplay)} onChange={e=>update({autoplay:e.target.checked})}/><i/></label><label className="pv2-switch"><span><T>Repetir vídeo</T></span><input type="checkbox" checked={Boolean(p.loop)} onChange={e=>update({loop:e.target.checked})}/><i/></label></>}
  <label><T>Descrição acessível</T><input className="input" value={String(p.alt||'')} onChange={e=>update({alt:e.target.value.slice(0,250)})}/></label>
  <label><T>Legenda (opcional)</T><input className="input" value={String(p.caption||'')} onChange={e=>update({caption:e.target.value.slice(0,250)})}/></label>
  {block.type!=='logo'&&<><div className="studio-field"><span><T>Proporção</T></span><StudioSelect label="Proporção" value={String(p.ratio||'16/9')} onChange={ratio=>update({ratio})} options={[{value:'21/9',label:'Panorâmico · 21:9'},{value:'16/9',label:'Vídeo · 16:9'},{value:'4/3',label:'Clássico · 4:3'},{value:'1/1',label:'Quadrado · 1:1'},{value:'auto',label:'Proporção original'}]}/></div><div className="studio-field"><span><T>Ajuste da mídia</T></span><StudioSelect label="Ajuste da mídia" value={String(p.fit||'cover')} onChange={fit=>update({fit})} options={[{value:'cover',label:'Preencher o banner'},{value:'contain',label:'Mostrar conteúdo inteiro'}]}/></div></>}
  {error&&<p className="co-property-error" role="alert">{error}</p>}
 </div>
}
