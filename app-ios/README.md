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
- Venda fictícia só no modo Apresentação, que existe apenas na versão de teste (TestFlight) e a prévia visual sem etiqueta é limitada à conta privada autorizada no TestFlight; os demais testadores continuam identificados. No app baixado da App Store ele some sozinho (`ambiente` em `SphexNative.swift`); antes de mandar para a loja, desligar também `APRESENTACAO` em `web/config.js`.
- Com a apresentação ligada, os widgets mostram os números dela; ao limpar, voltam os reais.
- Ilha Dinâmica: com o app aberto quem desenha é a tela (`#il`); fora dele é a do iPhone, que só abre sozinha quando a atualização leva `alerta`. O iPhone dá cerca de 30 s ao app depois que a pessoa sai.
- Repasse (Stripe) é automático. Saque (checkout SphexPay) só funciona na apresentação: o de verdade depende de uma rota no servidor e de `saque: true` em `financeiro()`.
- Mensagens do dia: textos em `server/notifications/revenueMessages.js`, os mesmos do servidor. Quando `/api/push/health` responde `iosConfigured: true`, o app deixa de programar as dele.
- Cartões Sphex (Meus cartões): visuais, sem número, bandeira ou saldo. O passe é assinado em `/api/wallet/pass` com `APPLE_PASS_SIGNER` (Vercel); sem a variável, o botão fica apagado. `nativo/SphexCarteira.swift` só abre a tela da Apple. Antes da App Store, trocar o botão pelo selo oficial "Adicionar à Carteira da Apple".
