import {T} from '../../i18n'
import {translate as uiText} from '../../i18n'
import {useAppLocale} from '../../i18n/localeStore'
import { CalendarDays,ChevronDown } from 'lucide-react'
import { periodOptions } from '../../services/analyticsService'
import { useDemoStore } from '../../store/useDemoStore'
import { GlassSelect } from '../liquid/GlassSelect'
import { appUiEnabled } from '../app-ui/appUi'

const appUi=appUiEnabled()
export function PeriodSelector(){useAppLocale(state=>state.locale);const period=useDemoStore(s=>s.period),setPeriod=useDemoStore(s=>s.setPeriod);return <div className="period-selector internal-filter-control">{appUi?<GlassSelect label={uiText("Período")} className="spx-chip ax-period" options={periodOptions.map(([value,label])=>({value,label:uiText(label)}))} value={period.preset} onChange={value=>setPeriod({...period,preset:value})} icon={<CalendarDays size={16}/>}/>:<label className="internal-filter-select"><CalendarDays className="internal-filter-icon" aria-hidden="true"/><select aria-label={uiText("Período")} className="internal-filter-value dashboard-period" value={period.preset} onChange={e=>setPeriod({...period,preset:e.target.value as typeof period.preset})}>{periodOptions.map(([key,label])=><option key={key} value={key}><T>{label}</T></option>)}</select><ChevronDown className="internal-filter-chevron" aria-hidden="true"/></label>}{period.preset==='custom'&&<div className="period-custom"><input aria-label={uiText("Data inicial")} type="date" className="input" value={period.from||''} onChange={e=>setPeriod({...period,from:e.target.value})}/><input aria-label={uiText("Data final")} type="date" className="input" value={period.to||''} onChange={e=>setPeriod({...period,to:e.target.value})}/></div>}</div>}
