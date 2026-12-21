# App do SphexPay para iPhone

App enxuto (Dashboard, Vendas, Financeiro, Premiações e Relatório) em Capacitor. O site completo continua no computador.

- `web/`: telas. `app.js` é a interface, `dados.js` fala com Supabase e com as rotas `/api` do site, `nativo.js` é a ponte com o iPhone.
- `nativo/`: Swift do app (Face ID, Chaves, ícones, avisos) e da extensão `SphexWidgets` (widgets e Ilha Dinâmica).
- `scripts/prepara_ios.py` e `projeto.rb`: montam o projeto do Xcode a cada build; a pasta `ios/` não vai para o Git.
- `versao.txt`: versão da loja. O número do build sobe sozinho.

## Conferir as telas
`npm ci && npm run build && node scripts/confere.mjs /tmp/telas cheio dark 852` (cenários: `cheio`, `vazio`, `fora`).

## Enviar ao TestFlight
No Codemagic, workflow **SphexPay iPhone → TestFlight**, só com o "pode mandar" da Geovana. Não há gatilho automático.

## Regras
- Só chaves públicas no app. Valores em centavos. Tela sem dado mostra "—", nunca um número inventado.
- Venda fictícia só no modo Apresentação e sempre com o selo "Demonstração". O widget nunca recebe número fictício.
- O repasse é automático pela Stripe: não existe botão de saque.
