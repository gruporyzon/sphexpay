import {describe,expect,it} from 'vitest'
import {createPresentationLedger,defaultPresentation,configError} from '../components/liquid/presentationScenario'
import {periodBounds} from '../lib/dashboardFinance'

const now=new Date('2026-12-20T15:00:00-03:00')
const approvedIn=(rows:ReturnType<typeof createPresentationLedger>,preset:'today'|'7d'|'30d'|'90d')=>{const {start,end}=periodBounds({preset},now);return rows.filter(r=>r.status==='approved'&&Date.parse(r.occurredAt)>=start.getTime()&&Date.parse(r.occurredAt)<=end.getTime())}

describe('ledger da apresentação',()=>{
 it('bate exatamente com o volume e as vendas pedidas no período configurado',()=>{
  const config={...defaultPresentation,volume:248000,sales:420,period:'30d' as const}
  const rows=approvedIn(createPresentationLedger(config,42,now),'30d')
  expect(rows).toHaveLength(420)
  expect(rows.reduce((sum,r)=>sum+r.amountCents,0)).toBe(24800000)
 })
 it('tem vendas em todos os filtros de período, não só no configurado',()=>{
  const rows=createPresentationLedger({...defaultPresentation,period:'7d'},7,now)
  for(const preset of ['7d','30d','90d'] as const)expect(approvedIn(rows,preset).length).toBeGreaterThan(0)
  expect(approvedIn(rows,'90d').length).toBeGreaterThan(approvedIn(rows,'30d').length)
 })
 it('aceita operações maiores (até 10.000 vendas)',()=>{
  expect(configError({...defaultPresentation,volume:5000000,sales:8000})).toBe('')
  expect(configError({...defaultPresentation,volume:5000000,sales:10001})).not.toBe('')
 })
})
