// A avaliação visual sem rótulos é exclusiva da conta pessoal autorizada em um app TestFlight.
// A prévia no navegador, demais testadores e o app da loja não recebem essa exceção.
export const visualTestePrivado=({testflight,nativo,uid,email})=>
 Boolean(testflight&&nativo&&uid&&String(email??'').trim().toLowerCase()==='gruporyzon@gmail.com')

export const rotuloPalco=(ativo,privado)=>ativo&&!privado?'Apresentação':''

// O nome cadastrado do produto não integra a notificação da avaliação privada.
export const textoAvisoVenda=({privado,valor,produto})=>
 privado?`Valor: ${valor}`:`${valor} · ${produto}`

export const tituloAvisoVenda=(privado,tituloPorMetodo)=>
 privado?'Venda aprovada!':tituloPorMetodo

export const produtoNoAviso=(privado,produto)=>privado?'':produto
