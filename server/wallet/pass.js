// Cartões Sphex na Carteira da Apple. É um passe visual, do tipo fidelidade: não paga nada e não leva
// número de cartão, bandeira nem saldo. A chave que assina fica só no servidor (APPLE_PASS_SIGNER).
import {createHash,createHmac} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import forge from 'node-forge'
import {PNG} from 'pngjs'

export const PASS_TYPE_ID='pass.br.com.sphexpay.cartao'
export const TEAM_ID='22V5BQSQMQ'
const SITE='https://www.sphexpay.com.br'
export const TIERS={
 business:{name:'Business',ink:[255,255,252],background:'rgb(112,108,102)'},
 forest:{name:'Forest',ink:[250,237,209],background:'rgb(8,34,20)'},
 platinum:{name:'Platinum',ink:[255,255,255],background:'rgb(118,120,124)'},
 black:{name:'Black',ink:[230,214,193],background:'rgb(16,16,19)'},
 gold:{name:'Gold',ink:[255,246,219],background:'rgb(142,108,52)'},
 red:{name:'Red',ink:[255,235,226],background:'rgb(140,12,20)'},
 blue:{name:'Blue',ink:[240,247,255],background:'rgb(10,54,150)'}
}
const TEXTS={
 'pt-BR':{holder:'Titular',category:'Categoria',about:'Sobre este cartão',aboutText:'Cartão de identificação da sua conta SphexPay. Não é meio de pagamento, não tem saldo e não substitui um cartão de banco.',contact:'Contato',description:'Cartão'},
 'en-US':{holder:'Holder',category:'Tier',about:'About this card',aboutText:'Identification card for your SphexPay account. It is not a payment method, holds no balance and does not replace a bank card.',contact:'Contact',description:'Card'},
 'es-ES':{holder:'Titular',category:'Categoría',about:'Sobre esta tarjeta',aboutText:'Tarjeta de identificación de su cuenta SphexPay. No es un medio de pago, no tiene saldo y no sustituye una tarjeta bancaria.',contact:'Contacto',description:'Tarjeta'}
}
const assets=join(dirname(fileURLToPath(import.meta.url)),'assets')

// APPLE_PASS_SIGNER: base64 de um PEM com a chave, o certificado do passe e o intermediário da Apple (WWDR G4).
let cached
export function passSigner(){
 const raw=(process.env.APPLE_PASS_SIGNER||'').trim()
 if(!raw)return null
 if(cached?.raw===raw)return cached.signer
 let signer=null
 try{
  const pem=Buffer.from(raw,'base64').toString('utf8')
  const certificates=(pem.match(/-----BEGIN CERTIFICATE-----[\s\S]+?-----END CERTIFICATE-----/g)||[]).map(item=>forge.pki.certificateFromPem(item))
  const key=forge.pki.privateKeyFromPem(pem.match(/-----BEGIN (?:RSA )?PRIVATE KEY-----[\s\S]+?-----END (?:RSA )?PRIVATE KEY-----/)[0])
  const certificate=certificates.find(item=>item.publicKey.n?.equals(key.n))
  const intermediate=certificates.find(item=>item!==certificate&&certificate?.isIssuer(item))
  const passType=certificate?.subject.attributes.find(item=>item.type==='0.9.2342.19200300.100.1.1')?.value
  if(certificate&&intermediate&&passType===PASS_TYPE_ID)signer={key,certificate,intermediate}
 }catch{signer=null}
 cached={raw,signer}
 return signer
}
export const passReady=(now=new Date())=>{const signer=passSigner();return Boolean(signer&&signer.certificate.validity.notAfter>now)}

export const cleanName=value=>{
 const name=typeof value==='string'?value.normalize('NFC').replace(/[\p{C}<>]/gu,'').replace(/\s+/g,' ').trim():''
 // sem números: o campo não pode virar lugar de guardar número de cartão
 return name.length>=2&&name.length<=32&&!/\p{N}/u.test(name)?name:''
}

export function passJson({tier,name,userId,language='pt-BR'}){
 const text=TEXTS[language]||TEXTS['pt-BR'],info=TIERS[tier]
 // mesmo usuário e mesma categoria = mesmo número de série: adicionar de novo atualiza, não duplica
 const serialNumber=createHmac('sha256','sphex-carteira').update(`${userId}:${tier}`).digest('hex').slice(0,32)
 const backFields=[{key:'about',label:text.about,value:text.aboutText},{key:'contact',label:text.contact,value:'gruporyzon@gmail.com\n'+SITE}]
 const holder={key:'holder',label:text.holder,value:name},category={key:'category',label:text.category,value:'Sphex '+info.name}
 return{
  formatVersion:1,passTypeIdentifier:PASS_TYPE_ID,teamIdentifier:TEAM_ID,serialNumber,organizationName:'SphexPay',
  description:`${text.description} Sphex ${info.name}`,groupingIdentifier:'sphex-cartoes',
  foregroundColor:'rgb(255,255,255)',labelColor:'rgb(222,222,226)',backgroundColor:info.background,
  // iOS 27: o cartão deitado ocupa o topo e o resto é preto, como um cartão de verdade na Carteira. Sem código de barras,
  // que cobriria a arte; marca e nome estão gravados nela. Antes do iOS 27 o iPhone usa "generic", com a cor da categoria.
  posterGeneric:{primaryFields:[{key:'art',label:'',value:' '}],backFields:[holder,category,...backFields]},
  generic:{headerFields:[{key:'tier',label:'',value:info.name.toUpperCase()}],primaryFields:[holder],secondaryFields:[category],backFields}
 }
}

// Nome gravado no cartão. Nome comprido vira primeiro e último, como nos cartões de banco.
// Medidas em pontos. Sem código de barras o iPhone amplia a arte (358 x 448) e corta cerca de 19 pontos de cada lado:
// marca e nome ficam no miolo visível e o metal vai até a borda. Se sobrar preto na borda, o iPhone desenha uma moldura
// cinza em volta do passe (medido em 23/12/2026 no iOS 27).
const CARD={x:55/3,y:0,width:964/3},UNIT=CARD.width/1536
const CARD_BOTTOM=CARD.y+969*UNIT,NAME_LEFT=CARD.x+98*UNIT,NAME_BASE=CARD.y+868*UNIT,NAME_WIDTH=620*UNIT
let letters
export function engravedName(name,scale,font){
 const upper=name.toLocaleUpperCase('pt-BR'),words=upper.split(' '),width=text=>[...text].reduce((sum,char)=>sum+(char===' '?font.space:font.glyphs[char]?.[2]??NaN)+font.track,0)
 return[upper,`${words[0]} ${words.at(-1)}`,words[0]].find(text=>width(text)<=NAME_WIDTH*scale)||''
}
async function artwork(tier,name,scale){
 letters??=JSON.parse(await readFile(join(assets,'letras.json'),'utf8'))
 const [card,sheet]=(await Promise.all([`${tier}-artwork@${scale}x.png`,`letras@${scale}x.png`].map(file=>readFile(join(assets,file))))).map(file=>PNG.sync.read(file))
 const font=letters[scale],ink=TIERS[tier].ink,top=Math.round(NAME_BASE*scale)-font.base
 let pen=NAME_LEFT*scale
 for(const char of engravedName(name,scale,font)){
  const glyph=font.glyphs[char]
  if(glyph){
   const left=Math.round(pen)-font.pad
   for(let y=0;y<sheet.height;y++)for(let x=0;x<glyph[1];x++){
    const alpha=sheet.data[(y*sheet.width+glyph[0]+x)*4]/255,at=((top+y)*card.width+left+x)*4
    if(alpha&&top+y<CARD_BOTTOM*scale)for(let c=0;c<3;c++)card.data[at+c]=Math.round(card.data[at+c]*(1-alpha)+ink[c]*alpha)
   }
  }
  pen+=(glyph?glyph[2]:font.space)+font.track
 }
 return[`artwork@${scale}x.png`,PNG.sync.write(card,{colorType:2})]
}

// ZIP sem compressão (os PNG já são comprimidos).
const table=Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0})
const crc32=data=>{let c=0xffffffff;for(const byte of data)c=table[(c^byte)&255]^(c>>>8);return(c^0xffffffff)>>>0}
export function zip(files){
 const body=[],directory=[];let offset=0
 for(const[name,data]of files){
  const label=Buffer.from(name),common=Buffer.alloc(26)
  common.writeUInt16LE(20,0);common.writeUInt16LE(0,4);common.writeUInt16LE(0x21,8);common.writeUInt32LE(crc32(data),10)
  common.writeUInt32LE(data.length,14);common.writeUInt32LE(data.length,18);common.writeUInt16LE(label.length,22)
  body.push(Buffer.from('PK\x03\x04','latin1'),common,label,data)
  const extra=Buffer.alloc(14);extra.writeUInt32LE(offset,10)
  directory.push(Buffer.from('PK\x01\x02\x14\x00','latin1'),common,extra,label)
  offset+=30+label.length+data.length
 }
 const central=Buffer.concat(directory),end=Buffer.alloc(22)
 end.write('PK\x05\x06',0,'latin1');end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);end.writeUInt32LE(central.length,12);end.writeUInt32LE(offset,16)
 return Buffer.concat([...body,central,end])
}

function sign(manifest,{key,certificate,intermediate}){
 const p7=forge.pkcs7.createSignedData()
 p7.content=forge.util.createBuffer(manifest.toString('binary'))
 p7.addCertificate(intermediate);p7.addCertificate(certificate)
 p7.addSigner({key,certificate,digestAlgorithm:forge.pki.oids.sha256,authenticatedAttributes:[
  {type:forge.pki.oids.contentType,value:forge.pki.oids.data},{type:forge.pki.oids.messageDigest},{type:forge.pki.oids.signingTime,value:new Date()}]})
 p7.sign({detached:true})
 return Buffer.from(forge.asn1.toDer(p7.toAsn1()).getBytes(),'binary')
}

export async function buildPass(input){
 const signer=passSigner()
 if(!signer)throw new Error('WALLET_NOT_CONFIGURED')
 const image=async(target,source=target)=>[target,await readFile(join(assets,source))]
 const files=[
  ['pass.json',Buffer.from(JSON.stringify(passJson(input)))],
  ...await Promise.all([
   image('icon.png'),image('icon@2x.png'),image('icon@3x.png'),image('logo@2x.png'),image('logo@3x.png'),
   image('primaryLogo@2x.png'),image('primaryLogo@3x.png'),
   artwork(input.tier,input.name,2),artwork(input.tier,input.name,3)])
 ]
 const manifest=Buffer.from(JSON.stringify(Object.fromEntries(files.map(([name,data])=>[name,createHash('sha1').update(data).digest('hex')]))))
 return zip([...files,['manifest.json',manifest],['signature',sign(manifest,signer)]])
}
