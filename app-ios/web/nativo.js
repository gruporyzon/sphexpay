// Ponte com o iPhone (nativo/SphexNative.swift). No navegador, usado só nos testes, cai em alternativas simples.
import {Capacitor,CapacitorHttp,registerPlugin} from '@capacitor/core'

export const noIphone=Capacitor.isNativePlatform()
const N=registerPlugin('SphexNative')
const tenta=async(f,padrao)=>{try{return await f()}catch{return padrao}}

export const vibra=tipo=>{if(noIphone)N.vibra({tipo}).catch(()=>{});else navigator.vibrate?.(8)}

// Sessão guardada no Chaves (Keychain) do iPhone, nunca em texto aberto.
export const cofre={
 getItem:async k=>noIphone?(await N.cofreLe({chave:k})).valor??null:localStorage.getItem(k),
 setItem:async(k,v)=>{if(noIphone)await N.cofreGrava({chave:k,valor:v});else localStorage.setItem(k,v)},
 removeItem:async k=>{if(noIphone)await N.cofreApaga({chave:k});else localStorage.removeItem(k)}
}
export const faceId=motivo=>noIphone?tenta(()=>N.faceId({motivo}),{ok:false}):Promise.resolve({ok:true})
export const trocaIcone=nome=>noIphone?tenta(()=>N.icone({nome}),{ok:false}):Promise.resolve({ok:true})
export const barra=claro=>{if(noIphone)N.barra({claro}).catch(()=>{})}
export const abreSite=url=>{if(noIphone)N.abre({url}).catch(()=>{});else window.open(url,'_blank','noopener')}
export const compartilha=texto=>noIphone?tenta(()=>N.compartilha({texto})):tenta(()=>navigator.share({text:texto}))
export const widget=dados=>{if(noIphone)N.widget({dados:JSON.stringify(dados)}).catch(()=>{})}
export const ilhaInicia=d=>noIphone?tenta(()=>N.ilhaInicia(d),{ok:false}):Promise.resolve({ok:false})
export const ilhaEncerra=()=>{if(noIphone)N.ilhaEncerra().catch(()=>{})}
export const avisosEstado=()=>noIphone?tenta(()=>N.avisosEstado(),{estado:'negado'}):Promise.resolve({estado:'web'})
export const avisosPede=()=>noIphone?tenta(()=>N.avisosPede(),{estado:'negado'}):Promise.resolve({estado:'web'})
export const agenda=itens=>noIphone?tenta(()=>N.agenda({itens})):Promise.resolve()
export const agendaLimpa=()=>{if(noIphone)N.agendaLimpa().catch(()=>{})}
export const ajustes=()=>{if(noIphone)N.ajustes().catch(()=>{})}
// Galeria do iPhone direto, sem o menu "câmera, arquivos". Devolve imagens prontas para a tela.
export const fotos=max=>noIphone?tenta(async()=>(await N.fotos({max})).fotos||[],[]):new Promise(ok=>{const i=document.createElement('input');i.type='file';i.accept='image/*';i.multiple=true;i.id='galeria';i.style.display='none';document.body.append(i);const fim=l=>{i.remove();ok(l)};i.oncancel=()=>fim([]);i.onchange=()=>Promise.all([...i.files].slice(0,max).map(f=>new Promise(r=>{const l=new FileReader();l.onload=()=>r(l.result);l.onerror=()=>r('');l.readAsDataURL(f)}))).then(fim);i.click()})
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
