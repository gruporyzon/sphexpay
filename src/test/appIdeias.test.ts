import { describe,expect,it } from 'vitest'
// @ts-expect-error módulo do app em JavaScript
import { correio,mensagem,parados,prazo,voltou } from '../../app-ios/web/recupera.js'
// @ts-expect-error módulo do app em JavaScript
import { anoDe,resumeAno,temporada } from '../../app-ios/web/ano.js'

const D=864e5,agora=new Date(2026,11,24,10).getTime()
const cob=(o={})=>({id:'c1',n:'Ana Sá',e:'ana@exemplo.com',p:'Aula',c:5000,s:'open',ate:'2026-12-25',url:'https://x.test/f',t:agora-D,pago:0,...o})
const ab=(o={})=>({id:'a1',n:'Caio',e:'caio@exemplo.com',pid:'p1',p:'Curso',c:19700,s:'pending',t:agora-D,...o})
describe('recuperar vendas',()=>{
 it('junta o que está parado sem repetir pessoa e produto, sem pagos e sem antigos',()=>{
  const l=parados([cob(),cob({id:'c2',s:'paid'}),cob({id:'c3',url:''})],[ab(),ab({id:'a2',t:agora-2*D}),ab({id:'a3',pid:'p2'}),ab({id:'a4',e:'z@exemplo.com',t:agora-31*D})],'https://s.test',agora)
  expect(l.map((x:{id:string})=>x.id).sort()).toEqual(['a1','a3','c1'])
 })
 it('só conta como recuperado o que foi pago depois do lembrete, uma vez',()=>{
  const lembr={c1:{h:agora-2*D,k:'cob'},c2:{h:agora,k:'cob'},a1:{h:agora-D,k:'pend',p:'Curso',n:'Caio'},a2:{h:agora-D,k:'pend',p:'Curso',n:'Caio'},a9:{h:agora-D,k:'pend',p:'Curso',n:'Bia'}}
  const vendas=[{id:'v1',s:'pago',t:agora,p:'Curso',n:'Caio',c:19700},{id:'v0',s:'pago',t:agora-3*D,p:'Curso',n:'Bia',c:19700}]
  expect(voltou(lembr,[cob({s:'paid',pago:agora-D}),cob({id:'c2',s:'paid',pago:agora-D})],[],vendas,agora-29*D)).toBe(5000+19700)
  expect(voltou(lembr,[],[ab(),ab({id:'a2'})],vendas,agora-29*D)).toBe(0)
 })
 it('diz o prazo pelo dia do calendário',()=>{
  expect([prazo('2026-12-23',agora),prazo('2026-12-24',agora),prazo('2026-12-25',agora),prazo('2027-01-02',agora)]).toEqual(['Venceu','Vence hoje','Vence amanhã','Vence em 9 dias'])
 })
 it('monta o e-mail sem deixar texto escapar para outro campo',()=>{
  const x={k:'pend',n:'Caio Prado',e:'a@b.co?bcc=z@z.co',p:'Curso & Cia',url:'https://s.test/p/1?a=1&b=2'},u=correio(x,mensagem(x,'R$ 1,00'))
  expect(u.split('?')).toHaveLength(2);expect(u).not.toContain('&bcc');expect(decodeURIComponent(u)).toContain('Oi, Caio!')
 })
})
describe('seu ano',()=>{
 it('soma em centavos inteiros e acha o melhor dia, mês, hora e produto',()=>{
  const v=(m:number,d:number,h:number,c:number,p='A',f='pix')=>({t:new Date(2026,m,d,h).getTime(),c,p,m:f})
  const r=resumeAno([v(0,5,9,1000),v(10,29,21,4000,'B'),v(10,29,21,3000,'B','cartao'),v(10,2,8,100)])
  expect(r).toMatchObject({tot:8100,n:4,hora:21,mesT:10,dia:{n:2,c:7000},prod:{n:'B',q:2,c:7000},met:{m:'pix',p:75}});expect(resumeAno([])).toBeNull()
 })
 it('em janeiro ainda mostra o ano que passou',()=>{
  expect([anoDe(new Date(2027,0,3)),anoDe(new Date(2026,11,24)),temporada(new Date(2027,0,3)),temporada(new Date(2027,1,1))]).toEqual([2026,2026,true,false])
 })
})
