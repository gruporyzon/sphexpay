// Ponte com o iPhone (nativo/SphexNative.swift). No navegador, usado só nos testes, cai em alternativas simples.
import {Capacitor,CapacitorHttp,registerPlugin} from '@capacitor/core'
import {Keyboard,KeyboardStyle} from '@capacitor/keyboard'

export const noIphone=Capacitor.isNativePlatform()
const N=registerPlugin('SphexNative')
const tenta=async(f,padrao)=>{try{return await f()}catch{return padrao}}

export const vibra=tipo=>{if(noIphone)N.vibra({tipo}).catch(()=>{});else navigator.vibrate?.(8)}

// Sessão guardada no Chaves (Keychain) do iPhone. Se o Chaves falhar neste aparelho, vai para um arquivo protegido do
// próprio app, e em último caso fica só na memória: entrar nunca pode depender de uma gravação que falhou.
const memoria={},arq=k=>'cofre-'+k.replace(/[^a-z0-9-]/g,'')
export const cofreEstado={modo:'chaves',erro:''}
export const cofre={
 getItem:async k=>{
  if(!noIphone)return localStorage.getItem(k)
  if(k in memoria)return memoria[k]
  const v=await tenta(async()=>(await N.cofreLe({chave:k})).valor??null,null);if(v)return memoria[k]=v
  const a=await tenta(async()=>(await N.arquivoLe({nome:arq(k)})).texto||null,null);if(a)return memoria[k]=a
  return tenta(async()=>localStorage.getItem(k),null)
 },
 setItem:async(k,v)=>{
  if(!noIphone)return localStorage.setItem(k,v)
  memoria[k]=v
  try{await N.cofreGrava({chave:k,valor:v});if((await N.cofreLe({chave:k})).valor!==v)throw new Error('leitura');cofreEstado.modo='chaves';N.arquivoApaga({nome:arq(k)}).catch(()=>{});await tenta(async()=>localStorage.removeItem(k));return}catch(e){await tenta(()=>N.cofreApaga({chave:k}));cofreEstado.erro=String(e?.code||e?.message||'')}
  cofreEstado.modo=await tenta(async()=>{await N.arquivoGrava({nome:arq(k),texto:v});if((await N.arquivoLe({nome:arq(k)})).texto!==v)throw new Error('leitura');return'arquivo'},'')
  // último recurso: a área só deste app no iPhone. Sem isto, a pessoa teria de entrar de novo a cada abertura.
  if(!cofreEstado.modo)cofreEstado.modo=await tenta(async()=>{localStorage.setItem(k,v);return'app'},'memoria')
  else await tenta(async()=>localStorage.removeItem(k))
 },
 removeItem:async k=>{
  if(!noIphone)return localStorage.removeItem(k)
  delete memoria[k];await tenta(()=>N.cofreApaga({chave:k}));await tenta(()=>N.arquivoApaga({nome:arq(k)}));await tenta(async()=>localStorage.removeItem(k))
 }
}
// Teclado: sem a barra de setas em cima; a tela recebe a altura e se ajusta junto.
export const teclado=f=>{
 if(noIphone){Keyboard.addListener('keyboardWillShow',i=>f(i.keyboardHeight||0));Keyboard.addListener('keyboardWillHide',()=>f(0));tenta(()=>Keyboard.setAccessoryBarVisible({isVisible:false}));tenta(()=>Keyboard.setScroll({isDisabled:true}))}
 else addEventListener('teclado',e=>f(e.detail))
}
export const tecladoCor=escuro=>{if(noIphone)tenta(()=>Keyboard.setStyle({style:escuro?KeyboardStyle.Dark:KeyboardStyle.Light}))}
export const faceId=motivo=>noIphone?tenta(()=>N.faceId({motivo}),{ok:false}):Promise.resolve({ok:true})
export const trocaIcone=nome=>noIphone?tenta(()=>N.icone({nome}),{ok:false}):Promise.resolve({ok:true})
export const barra=claro=>{if(noIphone)N.barra({claro}).catch(()=>{})}
export const abreSite=url=>{if(noIphone)N.abre({url}).catch(()=>{});else window.open(url,'_blank','noopener')}
export const compartilha=texto=>noIphone?tenta(()=>N.compartilha({texto}),{ok:false}):tenta(async()=>{await navigator.share?.({text:texto});return{ok:true}},{ok:false})
// Imagem (base64 de um JPEG) na folha de compartilhar do iPhone.
export const imagem=dados=>noIphone?tenta(()=>N.imagem({dados}),{ok:false}):Promise.resolve({ok:true})
// Abre o app de e-mail com a mensagem escrita; quem envia é a pessoa.
export const email=url=>noIphone?tenta(()=>N.email({url}),{ok:false}):Promise.resolve({ok:true})
// Inclinação do iPhone para o cartão em 3D. Só liga com o cartão na tela.
export const inclina=f=>{if(!noIphone)return()=>{};let h=null,fim=false;const para=()=>{h?.remove();N.inclina({ligado:false}).catch(()=>{})};N.addListener('inclina',f).then(x=>{h=x;if(fim)para();else N.inclina({ligado:true}).catch(()=>{})});return()=>{if(fim)return;fim=true;if(h)para()}}
export const widget=dados=>{if(noIphone)N.widget({dados:JSON.stringify(dados)}).catch(()=>{})}
// Ilha Dinâmica do iPhone. O sistema só a mostra quando a pessoa sai do app; dentro dele, quem desenha é a tela (#il).
export const ilhaInicia=d=>noIphone?tenta(()=>N.ilhaInicia(d),{ok:false}):Promise.resolve({ok:false})
export const ilhaMuda=dados=>{if(noIphone)N.ilhaMuda({dados}).catch(()=>{})}
export const ilhaRoteiro=passos=>{if(noIphone)N.ilhaRoteiro({passos}).catch(()=>{})}
export const avisa=d=>noIphone?tenta(()=>N.avisa(d),{ok:false}):Promise.resolve({ok:false})
export const ilhaEncerra=()=>{if(noIphone)N.ilhaEncerra().catch(()=>{})}
export const avisosEstado=()=>noIphone?tenta(()=>N.avisosEstado(),{estado:'negado'}):Promise.resolve({estado:'web'})
export const avisosPede=()=>noIphone?tenta(()=>N.avisosPede(),{estado:'negado'}):Promise.resolve({estado:'web'})
// grupo: 'apresentacao' ou 'dia' (mensagens por horário); um não apaga o outro
export const agenda=(itens,grupo)=>noIphone?tenta(()=>N.agenda({itens,grupo})):Promise.resolve()
export const agendaLimpa=(grupo,limparEntregues=false)=>{if(noIphone)N.agendaLimpa({grupo,limparEntregues}).catch(()=>{})}
// a hora e a bateria somem enquanto a ilha está aberta, como o iPhone faz
export const barraSome=some=>{if(noIphone)N.barraSome({some}).catch(()=>{})}
// teste = instalado pelo TestFlight
export const ambiente=()=>noIphone?tenta(()=>N.ambiente(),{teste:false}):Promise.resolve({teste:true})
export const ajustes=()=>{if(noIphone)N.ajustes().catch(()=>{})}
// Galeria do iPhone direto, sem o menu "câmera, arquivos". Devolve imagens prontas para a tela.
export const fotos=max=>noIphone?tenta(async()=>(await N.fotos({max})).fotos||[],[]):new Promise(ok=>{const i=document.createElement('input');i.type='file';i.accept='image/*';i.multiple=true;i.id='galeria';i.style.display='none';document.body.append(i);const fim=l=>{i.remove();ok(l)};i.oncancel=()=>fim([]);i.onchange=()=>Promise.all([...i.files].slice(0,max).map(f=>new Promise(r=>{const l=new FileReader();l.onload=()=>r(l.result);l.onerror=()=>r('');l.readAsDataURL(f)}))).then(fim);i.click()})
// Carteira da Apple: recebe o passe assinado (base64) e abre a tela "Adicionar" do iPhone.
export const carteira=passe=>noIphone?tenta(()=>N.carteira({passe}),{erro:'indisponivel'}):Promise.resolve({tem:true})
// Selo oficial da Apple, desenhado pelo próprio iPhone (PKAddPassButton). null = usar o nosso botão.
export const selo=escuro=>noIphone?tenta(()=>N.selo({escuro}),null):Promise.resolve(window.__selo||null)
// Arquivos do app, só neste aparelho e protegidos pela senha do iPhone.
export const arquivoLe=nome=>noIphone?tenta(async()=>(await N.arquivoLe({nome})).texto||'',''):Promise.resolve(localStorage.getItem(nome)||'')
export const arquivoGrava=(nome,texto)=>noIphone?tenta(async()=>{await N.arquivoGrava({nome,texto});return true},false):tenta(async()=>{localStorage.setItem(nome,texto);return true},false)
export const escuta=(evento,f)=>{if(noIphone)N.addListener(evento,f)}

// As rotas /api do site não aceitam outra origem: no iPhone o pedido sai pelo sistema, não pela página.
export async function pede(url,{method='GET',headers={},body}={}){
 if(noIphone){
  const r=await CapacitorHttp.request({url,method,headers:{Accept:'application/json',...(body?{'Content-Type':'application/json'}:{}),...headers},data:body,connectTimeout:15000,readTimeout:30000})
  return{status:r.status,dados:typeof r.data==='string'?tentaJson(r.data):r.data||{}}
 }
 const r=await fetch(url,{method,headers:{Accept:'application/json',...(body?{'Content-Type':'application/json'}:{}),...headers},body:body?JSON.stringify(body):undefined})
 return{status:r.status,dados:await r.json().catch(()=>({}))}
}
const tentaJson=t=>{try{return JSON.parse(t)}catch{return{}}}
