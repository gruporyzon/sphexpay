import {act,fireEvent,render,screen} from '@testing-library/react'
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest'
import {PresentationDock} from '../components/app-ui/PresentationDock'
import {PanelEvents} from '../components/app-ui/PanelEvents'
import {PresentationPanel} from '../components/app-ui/PresentationPanel'
import {MemoryRouter} from 'react-router-dom'
import {showEvent,useEvents} from '../components/app-ui/eventStore'
import {useStage} from '../components/app-ui/presentationStore'
import {PADRAO} from '../shared/stage/timeline'

const reservedLabel=/apresentação|demonstração|\bdemo\b/i

describe('rótulos fora do módulo de apresentação',()=>{
 beforeEach(()=>{
  sessionStorage.clear()
  useStage.getState().detach()
  useStage.getState().configure({...PADRAO})
  useEvents.setState({island:null,toast:null})
 })
 afterEach(()=>{
  useStage.getState().detach()
  useEvents.setState({island:null,toast:null})
 })
 it('mantém o controle informativo e os comandos, sem repetir o nome do módulo',()=>{
  useStage.getState().start('panel')
  const onSettings=vi.fn(),onLeave=vi.fn()
  const {container}=render(<PresentationDock onSettings={onSettings} onLeave={onLeave}/>)
  expect(screen.getByText('Simulação')).toBeInTheDocument()
  expect(container.textContent).not.toMatch(reservedLabel)
  fireEvent.click(screen.getByRole('button',{name:'Ajustes da simulação'}))
  expect(onSettings).toHaveBeenCalledOnce()
  fireEvent.click(screen.getByRole('button',{name:'Pausar'}))
  expect(useStage.getState().mode).toBe('')
  fireEvent.click(screen.getByRole('button',{name:'Recolher o controle da simulação'}))
  expect(screen.getByRole('button',{name:'Abrir o controle da simulação'})).toBeInTheDocument()
  expect(screen.getByText('Simulação')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button',{name:'Abrir o controle da simulação'}))
  fireEvent.click(screen.getByRole('button',{name:'Voltar aos meus números'}))
  expect(onLeave).toHaveBeenCalledOnce()
  expect(useStage.getState().staged).toBe(false)
 })
 it('omite os rótulos apenas na prévia visual privada e mantém valores e ações dos avisos',()=>{
  const {container}=render(<PanelEvents privateTestView/>)
  act(()=>{
   showEvent({place:'island',kind:'sale',title:'Venda aprovada',detail:'Produto A',cents:1000,staged:true})
   showEvent({place:'toast',kind:'pix',title:'Pix pendente',detail:'Produto B',cents:2000,staged:true})
  })
  expect(screen.getByText('Venda aprovada')).toBeInTheDocument()
  expect(screen.getByText('Pix pendente')).toBeInTheDocument()
  expect(screen.getByText('Produto A')).toBeInTheDocument()
  expect(screen.getByRole('button',{name:'Fechar aviso'})).toBeInTheDocument()
  expect(container.textContent).not.toMatch(/apresentação|demonstração|\bdemo\b|simulação|simulados/i)
  expect(container.querySelector('.ax-mock')).toBeNull()
 })
 it('permite encerrar pela página de controle mesmo com vendas ativas',()=>{
  useStage.getState().start('panel')
  render(<MemoryRouter><PresentationPanel/></MemoryRouter>)
  expect(screen.getByRole('button',{name:'Pausar'})).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button',{name:'Voltar aos meus números'}))
  expect(useStage.getState().staged).toBe(false)
  expect(useStage.getState().rows).toHaveLength(0)
 })
 it('identifica avisos simulados e não coloca identificação em avisos reais',()=>{
  const {container}=render(<PanelEvents/>)
  act(()=>{
   showEvent({place:'island',kind:'sale',title:'Venda aprovada',detail:'Produto',staged:true})
   showEvent({place:'toast',kind:'pix',title:'Pix pendente',detail:'Produto',staged:true})
  })
  expect(screen.getAllByText('Simulação')).toHaveLength(2)
  expect(container.textContent).not.toMatch(reservedLabel)
  act(()=>useEvents.setState({island:null,toast:null}))
  // Render fresh to avoid counting departing nodes during their exit animation.
  const {container:real}=render(<PanelEvents/>)
  act(()=>showEvent({place:'island',kind:'sale',title:'Venda real',detail:'Produto'}))
  expect(real.textContent).toContain('Venda real')
  expect(real.textContent).not.toContain('Simulação')
 })
})
