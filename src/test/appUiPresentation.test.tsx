import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest'
import {stageFinance,toRow} from '../components/app-ui/presentationEngine'
import {useStage} from '../components/app-ui/presentationStore'
import {fusedPath} from '../components/app-ui/FusedSidebar'
import {stageRates} from '../components/app-ui/PresentationProvider'
import {connectionData,inCurrency,lineData,slices} from '../components/app-ui/salesData'
import {niceTop,smooth} from '../components/app-ui/lineChart'
import {periodBounds,type FinancialTransaction} from '../lib/dashboardFinance'
import {ALCANCES,Linha,MAX,METODOS,MOEDAS,PADRAO,PLACAS,agenda,entra,limpaAjustes,limpaSessao,novaSessao,pausa,produtos,saca,saldo,segue,sessaoViva,vendido,type Ajustes} from '../shared/stage/timeline'
import {NOMES_BR,NOMES_EN} from '../shared/stage/names'

const now=new Date('2026-12-21T18:00:00-03:00'),at=now.getTime(),DAY=86_400_000
const sale=(over:Partial<FinancialTransaction>={}):FinancialTransaction=>({transactionId:Math.random().toString(36),buyerName:'Ana',productName:'Curso',productId:'c',paymentMethod:'Pix',status:'approved',amountCents:10000,feeCents:350,currency:'BRL',occurredAt:now.toISOString(),...over})
const session=(over:Partial<Ajustes>={},seed='teste1')=>novaSessao({...PADRAO,...over},null,{agora:at,semente:seed})

describe('linha do tempo da apresentação (site e app)',()=>{
 it('começa em zero de verdade e soma exatamente o valor escolhido',()=>{
  expect(new Linha(session()).rows).toEqual([])
  for(const ini of [1,989,4790,100000,1000000,4820037,1234567891,MAX])for(const moeda of MOEDAS){
   const rows=new Linha(session({ini,moeda})).rows
   expect(vendido(rows)).toBe(ini)
   expect(rows.every(row=>Number.isInteger(row.c)&&row.c>0&&row.t<=at)).toBe(true)
  }
 })
 it('dias anteriores ficam perto do escolhido e nunca se repetem',()=>{
  for(const dias of ALCANCES)for(const cresce of [true,false])for(const [de,ate] of [[20000,23000],[23000,23000]]){
   const current=session({ontem:true,de,ate,dias,cresce}),sums=new Map<number,number>()
   for(const row of new Linha(current).rows){const day=Math.ceil((current.zero-row.t)/DAY);sums.set(day,(sums.get(day)??0)+row.c)}
   const values=[...sums.values()];expect(values).toHaveLength(dias);expect(new Set(values).size).toBe(dias)
   expect(Math.min(...values)).toBeGreaterThanOrEqual(de*.9);expect(Math.max(...values)).toBeLessThanOrEqual(ate*1.1)
  }
 })
 it('dois aparelhos com a mesma sessão mostram as mesmas vendas',()=>{
  const live=segue(session({ontem:true,ini:500000}),{...PADRAO,passo:0,exato:false},{agora:at}),site=new Linha(live),app=new Linha(limpaSessao(JSON.parse(JSON.stringify(live)))!)
  for(let step=0;step<=60_000;step+=433)site.anda(at+step)
  site.anda(at+60_000);app.anda(at+60_000)
  expect(app.rows).toEqual(site.rows);expect(app.proxima).toEqual(site.proxima)
  const ahead=site.adiante(20_000);site.anda(at+80_000);for(const row of ahead)expect(site.rows).toContainEqual(row)
 })
 it('em euro e dólar não existe Pix e os compradores têm nome em inglês',()=>{
  expect(new Set(NOMES_EN).size).toBeGreaterThanOrEqual(70);expect(new Set(NOMES_BR).size).toBe(NOMES_BR.length)
  for(const moeda of ['EUR','USD'] as const){const rows=new Linha(session({moeda,ontem:true,de:50000,ate:90000})).rows
   expect(rows.some(row=>row.m==='pix'||row.m==='boleto')).toBe(false);expect(rows.every(row=>METODOS[moeda].includes(row.m)&&NOMES_EN.includes(row.n))).toBe(true)}
  expect(new Linha(session({ontem:true})).rows.every(row=>NOMES_BR.includes(row.n))).toBe(true)
 })
 it('a placa sai exatamente na venda escolhida, em qualquer moeda',()=>{
  for(const moeda of MOEDAS)for(const [alvo,count] of [[1,10],[3,30]] as const){
   const line=new Linha(segue(session({moeda,ini:12345}),{...PADRAO,alvo,passo:0},{agora:at})),goal=PLACAS.find(value=>value>line.brl)!
   line.anda(at+2000*(count-1));expect(line.brl).toBeLessThan(goal);line.anda(at+2000*count);expect(line.brl).toBeGreaterThanOrEqual(goal)
  }
 })
 it('usa os produtos cadastrados e converte o preço',()=>{
  expect(produtos([{id:'a',name:'Meu curso',cents:19700,currency:'BRL'}],'BRL')).toEqual([{id:'a',n:'Meu curso',c:19700}])
  expect(produtos([{id:'a',name:'Meu curso',cents:60700,currency:'BRL'}],'EUR')[0].c).toBe(10000)
  expect(produtos([],'USD')).toHaveLength(4)
 })
 it('agenda e saldo repartem o líquido inteiro',()=>{
  const line=new Linha(session({ini:300000,ontem:true,de:40000,ate:60000,libera:'semana'})),{livre,preso}=saldo(line.rows,[],at),plan=agenda(line.rows,at)
  expect(livre+preso).toBe(line.rows.reduce((sum,row)=>sum+entra(row),0));expect(preso).toBeGreaterThan(0)
  const today=line.rows.filter(row=>row.sai<=at&&row.sai>=new Date(at).setHours(0,0,0,0)).reduce((sum,row)=>sum+entra(row),0)
  expect(plan.semana+plan.depois).toBe(preso+today)
 })
 it('descarta o que não serve, da conta ou do navegador',()=>{
  expect(limpaAjustes({moeda:'GBP',ini:-5,passo:99,ticket:1e9,un:'dia',tipos:{venda:'sim'}})).toEqual(PADRAO)
  for(const bad of [null,{},{...session(),id:'<img>'},{...session(),taxa:0},{...session(),prod:[]},{...session(),trechos:[{from:-1}]}])expect(limpaSessao(bad)).toBeNull()
  expect(sessaoViva(session(),at+25*3_600_000)).toBe(false)
 })
 it('pausa, saque e limite não perdem nem criam venda',()=>{
  const paused=pausa(segue(session(),{...PADRAO,passo:0},{agora:at}),at+9000),line=new Linha(paused);line.anda(at+DAY);expect(line.rows).toHaveLength(4);expect(line.ligada).toBe(false)
  const free=saldo(line.rows,[],at+DAY).livre;expect(saldo(line.rows,saca(paused,free,at).saques,at+DAY).livre).toBe(0)
  const long=new Linha(segue(session(),{...PADRAO,passo:0},{agora:at}));long.anda(at+20*3_600_000);expect(long.viva).toBe(4000);expect(long.ligada).toBe(false)
 })
})
describe('estado da apresentação',()=>{
 beforeEach(()=>{vi.useFakeTimers({now});useStage.getState().detach();useStage.getState().setSource([],{});useStage.getState().configure({...PADRAO})})
 afterEach(()=>{useStage.getState().detach();vi.useRealTimers()})
 it('faz vendas no ritmo, pausa e volta sem deixar nada para trás',()=>{
  const {start,pause,leave}=useStage.getState();start('panel');expect(useStage.getState().rows).toHaveLength(0)
  vi.advanceTimersByTime(30_500);expect(useStage.getState().rows).toHaveLength(3)
  pause();vi.advanceTimersByTime(60_000);expect(useStage.getState()).toMatchObject({mode:'',staged:true});expect(useStage.getState().rows).toHaveLength(3)
  leave();expect(useStage.getState()).toMatchObject({staged:false,mode:'',rows:[],session:null})
 })
 it('uma venda agora entra na hora e mudar o ritmo não apaga as anteriores',()=>{
  useStage.getState().start('panel');vi.advanceTimersByTime(10_100);useStage.getState().dropNow();expect(useStage.getState().rows).toHaveLength(2)
  const before=useStage.getState().rows.map(row=>row.amountCents);useStage.getState().configure({passo:0});vi.advanceTimersByTime(400);expect(useStage.getState().rows.map(row=>row.amountCents)).toEqual(before)
  vi.advanceTimersByTime(4_100);expect(useStage.getState().rows).toHaveLength(4)
 })
 it('só saca o que existe',()=>{
  const state=useStage.getState();state.configure({ini:1_000_000,moeda:'EUR'});state.start('panel');state.pause()
  const {sales,session:open,withdraw}=useStage.getState(),balance=saldo(sales,[]).livre
  expect(withdraw(balance+1)).toBe(false);expect(withdraw(0)).toBe(false);expect(withdraw(10.5)).toBe(false);expect(withdraw(balance)).toBe(true)
  const next=useStage.getState().session!;expect(stageFinance(sales,next.saques,open!.moeda).payouts[0]).toMatchObject({amountCents:balance,currency:'EUR',status:'paid'});expect(saldo(sales,next.saques).livre).toBe(0)
 })
 it('só avisos não mexe nos números',()=>{useStage.getState().start('alerts');vi.advanceTimersByTime(61_000);expect(useStage.getState().staged).toBe(false);expect(useStage.getState().rows).toHaveLength(0)})
 it('mostra o euro sem conversão e soma em real para as placas',()=>{
  const current=session({moeda:'EUR',ini:9700}),row=toRow(new Linha(current).rows[0],current);expect(row).toMatchObject({currency:'EUR',demo:true})
  expect(inCurrency([sale({currency:'EUR',amountCents:10000})],'BRL',stageRates(current,{}))![0].amountCents).toBe(Math.round(10000*current.taxa))
 })
})
describe('menu lateral ligado',()=>{
 it('desenha uma peça só aberta e só a barra quando fechada',()=>{
  expect(fusedPath(800,1,300).match(/Z/g)).toHaveLength(1);expect(fusedPath(800,1,300)).not.toContain('NaN');expect(fusedPath(800,0,300).length).toBeLessThan(fusedPath(800,1,300).length)
 })
})
describe('contas dos gráficos',()=>{
 it('separa as vendas por hora ou por dia e marca o que ainda não aconteceu',()=>{
  const today=periodBounds({preset:'today'},now),data=lineData('gross',[sale(),sale({status:'declined'})],[],today,'BRL',now.getTime())
  expect(data.values).toHaveLength(24);expect(data.values[18]).toBe(10000);expect(data.values.reduce((a,b)=>a+b,0)).toBe(10000);expect(data.end).toBe(18);expect(data.open).toBe(true)
  expect(slices(periodBounds({preset:'7d'},now)).count).toBe(7);expect(slices(periodBounds({preset:'30d'},now)).count).toBe(30);expect(slices(periodBounds({preset:'90d'},now)).count).toBe(13)
 })
 it('não soma moedas sem cotação',()=>{expect(inCurrency([sale({currency:'USD'})],'BRL',[])).toBeNull();expect(inCurrency([sale()],'BRL',[])).toHaveLength(1)})
 it('conexões somam o mesmo dos dois lados e juntam o excesso',()=>{
  const rows=Array.from({length:7},(_,i)=>sale({productName:'P'+i,productId:'p'+i,paymentMethod:i%2?'card':'pix',amountCents:1000*(i+1)})),data=connectionData(rows,'BRL'),sum=(list:{cents:number}[])=>list.reduce((a,b)=>a+b.cents,0)
  expect(data.to).toHaveLength(4);expect(data.to.at(-1)!.name).toBe('Outros produtos');expect(sum(data.from)).toBe(28000);expect(sum(data.to)).toBe(28000);expect(sum(data.flows)).toBe(28000);expect(connectionData([],'BRL').empty).toBe(true)
 })
 it('curva não inventa valor negativo nem passa do pico',()=>{const line=smooth([0,0,500,0,0,900,0]);expect(Math.min(...line)).toBeGreaterThanOrEqual(-1e-9);expect(Math.max(...line)).toBeLessThanOrEqual(900+1e-9);expect(niceTop(900)).toBeGreaterThanOrEqual(900);expect(niceTop(0)).toBe(3)})
})

describe('aprovação e reembolso separados',()=>{
 it('92 de 100 autorizadas; 3 reembolsadas, 89 entram no faturamento e no saldo',()=>{
  const config={...PADRAO,passo:0,aprovacao:92,reembolso:3,libera:'agora' as const}
  for(const moeda of MOEDAS){
   const live=segue(session({moeda,libera:"agora"}),{...config,moeda},{agora:at}),line=new Linha(live)
   line.anda(at+200000)
   expect(line.rows).toHaveLength(100)
   const declined=line.rows.filter(v=>v.status==='declined'),refunds=line.rows.filter(v=>v.status==='refunded'),paid=line.rows.filter(v=>!v.status)
   expect(declined).toHaveLength(8);expect(refunds).toHaveLength(3);expect(paid).toHaveLength(89)
   expect(declined.every(v=>v.m==='cartao')).toBe(true)
   expect(vendido(line.rows)).toBe(paid.reduce((s,v)=>s+v.c,0))
   expect(saldo(line.rows,[],at+200000).livre).toBe(paid.reduce((s,v)=>s+v.liq,0))
   expect(agenda(line.rows,at+200000,at).dias.reduce((n,d)=>n+d.n,0)).toBe(89)
   expect(line.rows.map(v=>toRow(v,live)).filter(v=>v.status==='refunded')).toHaveLength(3)
   if(moeda==='BRL')expect(paid.some(v=>v.m==='apple')).toBe(true)
   else expect(line.rows.every(v=>v.m!=='pix'&&v.m!=='boleto')).toBe(true)
   const other=new Linha(limpaSessao(JSON.parse(JSON.stringify(live)))!);other.anda(at+200000);expect(other.rows).toEqual(line.rows)
  }
 })
 it('0% aprovação e 100% reembolso não liberam dinheiro',()=>{
  for(const [aprovacao,reembolso,status] of [[0,0,'declined'],[100,100,'refunded']] as const){
   const line=new Linha(segue(session(),{...PADRAO,passo:0,aprovacao,reembolso},{agora:at}))
   line.anda(at+20000);expect(line.rows.every(v=>v.status===status)).toBe(true)
   expect(vendido(line.rows)).toBe(0);expect(saldo(line.rows,[],at+20000)).toEqual({livre:0,preso:0})
  }
 })
})
