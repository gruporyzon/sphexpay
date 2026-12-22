import assert from 'node:assert/strict'
import {test} from 'node:test'
import {visualTestePrivado,rotuloPalco,textoAvisoVenda,tituloAvisoVenda,produtoNoAviso} from '../web/visual-teste.js'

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

test('notificação privada de venda aprovada inclui somente título e valor exato',()=>{
 const privado=visualTestePrivado(conta)
 for(const produto of ['Teste de produto','Produto teste','Demonstração','Curso de design']){
  assert.equal(tituloAvisoVenda(privado,'Venda aprovada no Pix'),'Venda aprovada no Pix')
  assert.equal(textoAvisoVenda({privado,valor:'R$ 197,35',produto}),'Valor: R$ 197,35')
  assert.equal(produtoNoAviso(privado,produto),'')
 }
})
test('o valor mantém moeda, casas decimais e preferências de privacidade',()=>{
 for(const valor of ['R$ 0,99','US$ 1,234.56','€ 1.234,56','••••']){
  assert.equal(textoAvisoVenda({privado:true,valor,produto:'Teste de produto'}),'Valor: '+valor)
 }
})
test('vitrine, demais testadores e loja mantêm o conteúdo anterior',()=>{
 for(const dados of [{...conta,nativo:false},{...conta,testflight:false},{...conta,email:'outro@exemplo.com'}]){
  const privado=visualTestePrivado(dados),produto='Teste de produto'
  assert.equal(tituloAvisoVenda(privado,'Venda aprovada no Pix'),'Venda aprovada no Pix')
  assert.equal(textoAvisoVenda({privado,valor:'R$ 197,35',produto}),'R$ 197,35 · Teste de produto')
  assert.equal(produtoNoAviso(privado,produto),produto)
 }
})
