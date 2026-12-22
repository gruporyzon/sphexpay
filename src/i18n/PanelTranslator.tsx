// Leva o idioma escolhido a todos os textos do painel, inclusive os módulos novos que nascem em português.
import {useEffect,useRef} from 'react'
import {criaTradutor,ligaTradutor} from '../shared/i18n/translator'
import {messages} from './messages'
import {useAppLocale} from './localeStore'
import {criaRegras,textos} from '../shared/i18n/textos'

const all={...messages,...textos}
export const panelTranslator=criaTradutor(all,criaRegras(all))
export function PanelTranslator(){
 const locale=useAppLocale(state=>state.locale),live=useRef<ReturnType<typeof ligaTradutor>|null>(null),current=useRef(locale)
 useEffect(()=>{live.current=ligaTradutor(document.body,panelTranslator.tr,current.current);return()=>{live.current?.para();live.current=null}},[])
 useEffect(()=>{current.current=locale;live.current?.troca(locale)},[locale])
 return null
}
