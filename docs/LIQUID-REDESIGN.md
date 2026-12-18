# SphexPay Liquid — etapa 1 (preview de design)

## Rodar
No checkout desta branch: `npm ci`, `npm run dev`, abra `/dev/liquid-preview`.
A rota é exclusiva de desenvolvimento; não altera /app, /entrar, /pay ou qualquer API.
Os valores, nomes de compradores, cotações e contadores são fictícios. Não executar ações de pagamento, cobrança, saque ou logout através da prévia.

## Arquitetura
- Componentes em `src/components/liquid`: KpiCard/AnimatedNumber/DotMatrix, Chart, Navigation (Sidebar, BottomNav, QuickActions), ProfileMenu, TransactionRow, LiquidDashboard e model.
- Tailwind CSS + CSS escopado com tokens; Framer Motion 12.38.0; Lucide e SVG próprio.
- Marca #0080ff e símbolo oficial reduzido em máscara; fundo #000/#fff.
- Mobile: navegação flutuante, cards em snap, hero de saldo, sheet arrastável, ações rápidas; desktop: sidebar flutuante e recolhível, grid de quatro KPIs.
- Estados de preview: `?state=error` e `?state=loading`; filtros e exportação CSV são locais e demonstrativos.
- Perfil e ações futuras abrem demonstrações, não páginas reais ou operações financeiras.

## Validação realizada
Em um harness isolado usando React 19 + Vite 7, os componentes passaram no TypeScript, ESLint (configuração equivalente à raiz) e build. Chromium/Playwright: 360, 390, 430, 768, 1024, 1440 e 1920 px nos dois temas; 14 combinações, sem overflow horizontal detectado, recortes detectados nos blocos verificados ou erros de JavaScript. Troca manual de tema, menus de perfil e Mais, ação central e recuperação de erro verificados.
Full build do projeto e FPS em iPhone/dispositivo físico ainda não foram verificados.

## Próxima etapa
Aplicar o sistema ao shell autenticado e aos módulos existentes preservando as rotas, permissões, chamadas e operações atuais. Integrar métricas reais no lugar do model fictício; MRR, saldos e reserva precisam vir das fontes oficiais da aplicação, sem estimativas. Manter login e checkout públicos intactos. Revisar estados e layouts de cada módulo antes de integrar /app.
