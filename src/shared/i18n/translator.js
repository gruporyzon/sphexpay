// Tradutor de tela, o mesmo no site e no app do iPhone. O código escreve em português e o texto que aparece é trocado
// antes de a tela ser pintada. O original fica guardado: voltar ao português é na hora. Nome de gente e de produto leva translate="no".
const ATR=['aria-label','placeholder','title','alt','aria-valuetext'],PULA='script,style,textarea,[translate="no"],[contenteditable="true"]'
export function criaTradutor(dicionario,regras=[]){
 const memo={},faltou=new Set()
 const tr=(texto,lingua)=>{
  if(lingua==='pt-BR'||!texto||!/\p{L}{2}/u.test(texto))return texto
  const m=memo[lingua]??=new Map();let r=m.get(texto)
  if(r===undefined){
   const ini=texto.match(/^\s*/)[0],fim=texto.match(/\s*$/)[0],k=texto.replace(/\s+/g,' ').trim(),d=dicionario[k]?.[lingua]
   r=d
   if(r===undefined)for(const[re,o]of regras){const x=k.match(re);if(x){const y=o[lingua];r=typeof y==='function'?y(...x.slice(1).map(v=>v??'')):y.replace(/\$(\d)/g,(_,n)=>x[n]??'');break}}
   if(r===undefined){faltou.add(k);r=k}
   r=ini+r+fim;if(m.size>4000)m.clear();m.set(texto,r)
  }
  return r
 }
 return{tr,faltou}
}
/** Traduz tudo que já está em `raiz` e o que entrar depois. Devolve como trocar de idioma e como desligar. */
export function ligaTradutor(raiz,tr,lingua0){
 let lingua=lingua0;const txt=new WeakMap(),atr=new WeakMap()
 const no=n=>{const g=txt.get(n);if(g&&g.o===n.data&&g.l===lingua)return;const src=g&&g.o===n.data?g.s:n.data;if(lingua==='pt-BR'&&!g)return;if(n.parentElement?.closest(PULA))return;const o=tr(src,lingua);txt.set(n,{s:src,o,l:lingua});if(o!==n.data)n.data=o}
 const at=(e,a)=>{const v=e.getAttribute(a);if(v===null)return;let m=atr.get(e);const g=m?.[a];if(g&&g.o===v&&g.l===lingua)return;const src=g&&g.o===v?g.s:v;if(lingua==='pt-BR'&&!g)return;if(e.closest('[translate="no"]'))return;const o=tr(src,lingua);if(!m)atr.set(e,m={});m[a]={s:src,o,l:lingua};if(o!==v)e.setAttribute(a,o)}
 const anda=r=>{if(r.nodeType===3)return no(r);if(r.nodeType!==1)return;for(const a of ATR)if(r.hasAttribute(a))at(r,a);for(const e of r.querySelectorAll('[aria-label],[placeholder],[title],[alt],[aria-valuetext]'))for(const a of ATR)if(e.hasAttribute(a))at(e,a);const w=document.createTreeWalker(r,4);while(w.nextNode())no(w.currentNode)}
 const ob=new MutationObserver(l=>{for(const m of l)if(m.type==='characterData')no(m.target);else if(m.type==='attributes')at(m.target,m.attributeName);else for(const n of m.addedNodes)anda(n)})
 const observa=()=>ob.observe(raiz,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATR})
 let on=false;const poe=l=>{lingua=l;if(l!=='pt-BR'&&!on){on=true;observa()}anda(raiz);if(l==='pt-BR'&&on){on=false;ob.takeRecords();ob.disconnect()}}
 poe(lingua);return{troca:poe,para:()=>{poe('pt-BR');ob.disconnect()}}
}
