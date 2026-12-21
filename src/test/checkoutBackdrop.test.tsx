import {beforeEach,describe,expect,it,vi} from 'vitest'
import {render,screen,waitFor} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useState} from 'react'
import {CheckoutExperience} from '../features/products/CheckoutExperience'
import {CheckoutBackdropPanel} from '../features/products/CheckoutBackdropPanel'
import {activeCheckoutBackdrop,checkoutTones,defaultCheckoutBackdrop,readCheckoutBackdrop} from '../features/products/checkoutBackdrop'
import {validateCheckoutMedia} from '../features/products/checkoutMedia'
import {hslToHex} from '../features/products/StudioControls'
import {defaultCheckoutDesign,templateLayout} from '../features/products/checkoutService'
import type {CheckoutDesign} from '../features/products/checkoutService'

const media=vi.hoisted(()=>({upload:vi.fn()}))
vi.mock('../features/products/checkoutMedia',async original=>({...await original<typeof import('../features/products/checkoutMedia')>(),uploadCheckoutMedia:media.upload}))
const product={id:'p',name:'Curso',description:'',imageUrl:null,warrantyDays:null,producerDisplayName:'Loja'}
const design=(backdrop?:unknown)=>({...defaultCheckoutDesign,...(backdrop?{backdrop}:{})}) as CheckoutDesign
const show=(value:CheckoutDesign)=>render(<CheckoutExperience product={product} price={1000} currency="BRL" layout={templateLayout('minimal')} design={value}/>).container
beforeEach(()=>{vi.clearAllMocks();HTMLMediaElement.prototype.play=vi.fn().mockResolvedValue(undefined)})

describe('Fundo do checkout',()=>{
 it('não muda nada nos checkouts já publicados',()=>{const el=show(design());expect(el.querySelector('.co-backdrop')).toBeNull();expect(el.querySelector('.co-has-backdrop')).toBeNull()})
 it('descarta valores inválidos ou perigosos vindos do banco',()=>{
  expect(readCheckoutBackdrop(design({kind:'script',gradient:'url(x)',veil:999,blur:-4,position:'x'}))).toEqual({...defaultCheckoutBackdrop,veil:90,blur:0})
  for(const url of ['javascript:alert(1)','http://site.com/a.gif','data:text/html,x',''])expect(activeCheckoutBackdrop(design({kind:'image',url}))).toBeNull()
 })
 it('mostra foto ou GIF e volta à cor lisa quando a mídia falha',async()=>{
  const el=show(design({kind:'image',url:'https://cdn.site.com/fundo.gif',veil:40})),img=el.querySelector<HTMLImageElement>('.co-backdrop img')!
  expect(img.src).toBe('https://cdn.site.com/fundo.gif');expect(img.alt).toBe('')
  img.dispatchEvent(new Event('error'));await waitFor(()=>expect(el.querySelector('.co-backdrop img')).toBeNull())
 })
 it('toca o vídeo mudo, em repetição e dentro da página',()=>{const v=show(design({kind:'video',url:'https://cdn.site.com/f.mp4'})).querySelector<HTMLVideoElement>('.co-backdrop video')!;expect(v.muted&&v.loop&&v.hasAttribute('playsinline')).toBe(true);expect(v.controls).toBe(false)})
 it('aceita GIF verdadeiro e recusa arquivo disfarçado',async()=>{
  await expect(validateCheckoutMedia(new File(['GIF89a......'],'a.gif',{type:'image/gif'}))).resolves.toBe('image')
  await expect(validateCheckoutMedia(new File(['<script>....'],'a.gif',{type:'image/gif'}))).rejects.toThrow('não corresponde')
 })
 it('converte as cores do seletor próprio',()=>{expect(hslToHex(0,0,0)).toBe('#000000');expect(hslToHex(0,0,100)).toBe('#ffffff');expect(hslToHex(210,100,50)).toBe('#0080ff')})
})
function Panel({start,spy}:{start:CheckoutDesign;spy:(d:CheckoutDesign)=>void}){const [value,setValue]=useState(start);return <CheckoutBackdropPanel value={value} set={d=>{spy(d);setValue(d)}} sellerId="s" checkoutId="c" onBusy={()=>{}}/>}
describe('Painel de fundo',()=>{
 it('troca o degradê junto com as cores que mantêm o texto legível',async()=>{
  const spy=vi.fn(),user=userEvent.setup();render(<Panel start={design()} spy={spy}/>)
  await user.click(screen.getByRole('radio',{name:'Degradê'}));expect(spy.mock.lastCall![0]).toMatchObject({...checkoutTones.dark,backdrop:{kind:'gradient',gradient:'aura'}})
  await user.click(screen.getByRole('radio',{name:'Gelo'}));expect(spy.mock.lastCall![0]).toMatchObject({...checkoutTones.light,backdrop:{gradient:'gelo'}})
 })
 it('usa o arquivo enviado e explica quando o envio falha',async()=>{
  const spy=vi.fn(),user=userEvent.setup();render(<Panel start={design()} spy={spy}/>);await user.click(screen.getByRole('radio',{name:'Foto'}))
  media.upload.mockResolvedValueOnce({kind:'image',url:'https://cdn.site.com/x.jpg'});await user.upload(screen.getByLabelText('Arquivo de fundo'),new File(['x'],'x.jpg',{type:'image/jpeg'}))
  await waitFor(()=>expect(spy.mock.lastCall![0].backdrop).toMatchObject({kind:'image',url:'https://cdn.site.com/x.jpg'}))
  media.upload.mockRejectedValueOnce(new Error('Sem conexão.'));await user.upload(screen.getByLabelText('Arquivo de fundo'),new File(['x'],'y.jpg',{type:'image/jpeg'}))
  expect(await screen.findByRole('alert')).toHaveTextContent('Sem conexão.');expect(spy.mock.lastCall![0].backdrop.url).toBe('https://cdn.site.com/x.jpg')
 })
})
