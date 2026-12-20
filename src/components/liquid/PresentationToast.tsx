import {useEffect} from 'react'
import {AnimatePresence,motion} from 'framer-motion'
import {CheckCircle2,Clock3,XCircle,X} from 'lucide-react'
import {eventOptions,presentationMoney,type PresentationEvent} from './presentationScenario'
export function PresentationToast({event,onClose,preview=false,quiet=false}:{event:PresentationEvent|null;onClose:()=>void;preview?:boolean;quiet?:boolean}){
 useEffect(()=>{if(!event)return;const timer=setTimeout(onClose,5000);return()=>clearTimeout(timer)},[event,onClose]);
 return <AnimatePresence>{event&&<motion.aside key={event.id} className={'spx-scenario-toast '+event.status} role="status" initial={{opacity:0,y:-12,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:-8}} transition={{duration:.2}}><div className="spx-scenario-toast-icon">{event.status==='approved'?<CheckCircle2 size={22}/>:event.status==='pending'?<Clock3 size={22}/>:<XCircle size={22}/>}</div><div className="spx-scenario-toast-copy">{!quiet&&<small>{preview?'Prévia · dados simulados':'Dados simulados'}</small>}{quiet&&<small>SphexPay · agora</small>}<strong>{eventOptions.find(x=>x.value===event.status)?.label}</strong><span>{presentationMoney(event.cents)} · {event.method}</span><small>{event.product}</small></div><button type="button" aria-label="Fechar notificação" onClick={onClose}><X size={16}/></button></motion.aside>}</AnimatePresence>
}
