import assert from 'node:assert/strict'
import {test} from 'node:test'
import {visualTestePrivado,rotuloPalco} from '../web/visual-teste.js'

const conta={testflight:true,nativo:true,uid:'conta-autenticada',email:'gruporyzon@gmail.com'}
test('a conta privada autenticada no TestFlight recebe a prévia visual limpa',()=>{
 assert.equal(visualTestePrivado(conta),true)
 assert.equal(visualTestePrivado({...conta,email:' GRUPORYZON@GMAIL.COM '}),true)
 assert.equal(rotuloPalco(true,visualTestePrivado(conta)),'')
})
test('a vitrine, a loja, outros testadores e uma conta ausente não removem rótulos',()=>{
 for(const dados of [
  {...conta,nativo:false},{...conta,testflight:false},{...conta,uid:''},
  {...conta,email:'outro@exemplo.com'},{...conta,email:null}
 ]){
  assert.equal(visualTestePrivado(dados),false)
  assert.equal(rotuloPalco(true,visualTestePrivado(dados)),'Apresentação')
 }
})
test('dados reais não recebem rótulo de apresentação em nenhum ambiente',()=>{
 assert.equal(rotuloPalco(false,true),'')
 assert.equal(rotuloPalco(false,false),'')
})
