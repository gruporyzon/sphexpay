// Temas do app, em um lugar só. As cores de tela ficam em estilo.css (#app.<classe>); aqui ficam as das cenas desenhadas.
// aura = fundo, meio e luz da carteira viva; globo = [escuro de dentro, de fora, claro de dentro, de fora, terra, ponto, ponto no claro]; ano = imagem para stories.
export const TEMAS={
 azul:{nome:'Azul',classe:'',aura:[[7,14,170],[16,62,232],[0,172,214]],globo:['#0c2a78','#030817','#dff2ff','#a9d8f5','#2b6cff','#19b6ff','#2b6cff'],ano:['#1c55ff','#22b8ff','#0711b8','#02042e']},
 verm:{nome:'Vermelho',classe:'vm',aura:[[26,8,11],[158,24,30],[255,104,70]],globo:['#4a0f13','#120405','#ffe6e1','#f6b9b0','#b9373a','#ff7a5c','#e5363a'],ano:['#c21f2b','#ff7a5c','#4a070b','#1d0305']},
 violeta:{nome:'Violeta',classe:'vi',aura:[[30,8,96],[104,44,226],[226,120,255]],globo:['#2c1268','#0a0419','#efe6ff','#cdb8f7','#7c45ef','#d08cff','#7a3df0'],ano:['#6b2be6','#d08cff','#2c0c86','#0d0328']},
 ouro:{nome:'Ouro',classe:'ou',aura:[[22,14,5],[142,92,20],[255,214,128]],globo:['#4a3209','#120c02','#fff4d9','#efd59a','#b98a2c','#ffd27a','#a3741a'],ano:['#a87418','#ffd98c','#4a2f06','#1a1002']},
 titanio:{nome:'Titânio',classe:'ti',aura:[[14,16,21],[78,87,104],[226,234,246]],globo:['#2b3039','#090a0d','#f1f4f8','#c6cdd8','#7d8798','#dfe7f2','#5d6677'],ano:['#667084','#dfe7f2','#262b34','#0b0d11']}
}
export const temaDe=k=>TEMAS[k]||TEMAS.azul
