import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest'
import {aimQueue,cleanStage,defaultStage,nextSale,seedRows,stageBalance,stageFinance,totalCents,MAX_START} from '../components/app-ui/presentationEngine'
import {useStage} from '../components/app-ui/presentationStore'
import {connectionData,inCurrency,lineData,slices} from '../components/app-ui/salesData'
import {niceTop,smooth} from '../components/app-ui/lineChart'
import {periodBounds,type FinancialTransaction} from '../lib/dashboardFinance'

const seeded=(seed:number)=>()=>(seed=seed*16807%2147483647)/2147483647
const now=new Date('2026-12-21T18:00:00-03:00')
const sale=(over:Partial<FinancialTransaction>={}):FinancialTransaction=>({transactionId:Math.random().toString(36),buyerName:'Ana',productName:'Curso',productId:'c',paymentMethod:'Pix',status:'approved',amountCents:10000,feeCents:350,currency:'BRL',occurredAt:now.toISOString(),...over})

describe('apresentação do visual do app',()=>{
 it('começa em zero de verdade e soma exatamente o valor escolhido',()=>{
  expect(seedRows(0,now.getTime())).toEqual([])
  for(const cents of [1,989,4790,100000,1000000,4820037,10000000,1234567891,MAX_START]){
   const rows=seedRows(cents,now.getTime(),seeded(7))
   expect(totalCents(rows)).toBe(cents)
   expect(rows.length).toBeLessThanOrEqual(401)
   for(const row of rows){expect(Number.isInteger(row.amountCents)).toBe(true);expect(Date.parse(row.occurredAt)).toBeLessThanOrEqual(now.getTime());expect(row.demo).toBe(true)}
  }
 })
 it('as próximas N vendas chegam exatamente na próxima placa',()=>{
  for(const [sales,sold] of [[10,0],[30,999_999],[500,999_900],[100,4_820_000],[20,499_999_990]] as const){
   const queue=aimQueue(sales,sold,seeded(sales)),target=[1_000_000,10_000_000,50_000_000,100_000_000,500_000_000].find(value=>value>sold)!
   expect(queue.reduce((a,b)=>a+b,0)).toBe(target-sold)
   expect(queue.every(value=>Number.isInteger(value)&&value>0)).toBe(true)
  }
  expect(aimQueue(10,600_000_000)).toEqual([]);expect(aimQueue(0,0)).toEqual([])
 })
 it('usa a fila da placa antes do preço normal',()=>{
  const {row,queue}=nextSale(defaultStage,[1234,99],now.getTime(),seeded(3));expect(row.amountCents).toBe(1234);expect(queue).toEqual([99])
 })
 it('descarta configuração salva que não serve',()=>{
  expect(cleanStage({startCents:-5,step:99,ticket:1e9,unit:'dia',place:'fora',kinds:{sale:'sim'}})).toEqual(defaultStage)
  expect(cleanStage(null)).toEqual(defaultStage)
 })
})
describe('estado da apresentação',()=>{
 beforeEach(()=>{vi.useFakeTimers({now});useStage.getState().leave();useStage.getState().configure({...defaultStage})})
 afterEach(()=>{useStage.getState().leave();vi.useRealTimers()})
 it('faz vendas no ritmo, pausa e volta sem deixar nada para trás',()=>{
  const {start,pause,leave}=useStage.getState();start('panel');expect(useStage.getState().rows).toHaveLength(0)
  vi.advanceTimersByTime(30_500);expect(useStage.getState().rows).toHaveLength(3)
  pause();vi.advanceTimersByTime(60_000);expect(useStage.getState().rows).toHaveLength(3)
  leave();expect(useStage.getState()).toMatchObject({staged:false,mode:'',rows:[],withdrawals:[]})
  expect(vi.getTimerCount()).toBeLessThanOrEqual(1)
 })
 it('só saca o que existe',()=>{
  const state=useStage.getState();state.configure({startCents:1_000_000});state.start('panel');state.pause()
  const {rows,withdraw}=useStage.getState(),balance=stageBalance(rows,[])
  expect(withdraw(balance+1)).toBe(false);expect(withdraw(0)).toBe(false);expect(withdraw(10.5)).toBe(false);expect(withdraw(balance)).toBe(true)
  const {withdrawals}=useStage.getState();expect(stageBalance(rows,withdrawals)).toBe(0)
  expect(stageFinance(rows,withdrawals).payouts[0]).toMatchObject({amountCents:balance,status:'paid'})
 })
 it('só avisos não mexe nos números',()=>{useStage.getState().start('alerts');vi.advanceTimersByTime(61_000);expect(useStage.getState().staged).toBe(false);expect(useStage.getState().rows).toHaveLength(0)})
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
