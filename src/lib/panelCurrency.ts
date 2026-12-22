// Moeda em que o painel soma os valores. É real; só a apresentação troca, enquanto estiver aberta.
import type {Currency} from './dashboardFinance'
let current:Currency='BRL'
export const panelCurrency=()=>current
export const setPanelCurrency=(currency:Currency)=>{current=currency}
