// Textos do painel e do app em português, inglês e espanhol. Uma linha por texto: português ¦ inglês ¦ espanhol.
const LINHAS=`
Barra lateral ¦ Sidebar ¦ Barra lateral
SphexPay, ir para a Visão geral ¦ SphexPay, go to Overview ¦ SphexPay, ir a Visión general
Visão ¦ View ¦ Visión
Criar ¦ Create ¦ Crear
Dinheiro ¦ Money ¦ Dinero
Recolher barra lateral ¦ Collapse sidebar ¦ Contraer barra lateral
Recolher ¦ Collapse ¦ Contraer
Manter o menu aberto ¦ Keep the menu open ¦ Mantener el menú abierto
Manter aberto ¦ Keep open ¦ Mantener abierto
Abrir perfil na barra lateral ¦ Open profile in the sidebar ¦ Abrir perfil en la barra lateral
Buscar ou ir para… ¦ Search or go to… ¦ Buscar o ir a…
Hoje · vendas e saldo disponível ¦ Today · sales and available balance ¦ Hoy · ventas y saldo disponible
Atualizar indicadores ¦ Refresh figures ¦ Actualizar indicadores
Carteira ¦ Wallet ¦ Cartera
Esconder o saldo ¦ Hide balance ¦ Ocultar saldo
Mostrar o saldo ¦ Show balance ¦ Mostrar saldo
Saldo escondido ¦ Balance hidden ¦ Saldo oculto
Abrir o Financeiro ¦ Open Finance ¦ Abrir Finanzas
Carregando indicadores ¦ Loading figures ¦ Cargando indicadores
Apresentação ¦ Presentation ¦ Presentación
Simulação ¦ Simulation ¦ Simulación
Controle da simulação ¦ Simulation controls ¦ Control de la simulación
Abrir o controle da simulação ¦ Open simulation controls ¦ Abrir el control de la simulación
Recolher o controle da simulação ¦ Collapse simulation controls ¦ Contraer el control de la simulación
Ajustes da simulação ¦ Simulation settings ¦ Ajustes de la simulación
Bom dia ¦ Good morning ¦ Buenos días
Boa tarde ¦ Good afternoon ¦ Buenas tardes
Boa noite ¦ Good evening ¦ Buenas noches
Veja sua atividade ¦ See your activity ¦ Mira tu actividad
Todos os produtos ¦ All products ¦ Todos los productos
Consultando o saldo ¦ Checking balance ¦ Consultando el saldo
Não foi possível consultar o saldo ¦ Could not check the balance ¦ No se pudo consultar el saldo
Conecte sua conta de pagamentos ¦ Connect your payment account ¦ Conecta tu cuenta de pagos
Ambiente de teste ¦ Test mode ¦ Modo de prueba
Período escolhido ¦ Chosen period ¦ Período elegido
Saldo total ¦ Total balance ¦ Saldo total
Cobre sem sair daqui ¦ Charge without leaving ¦ Cobra sin salir de aquí
Crie um link de Pix, cartão ou boleto e mande para o cliente. ¦ Create a Pix, card or boleto link and send it to your customer. ¦ Crea un enlace de Pix, tarjeta o boleto y envíalo al cliente.
Criar cobrança ¦ Create charge ¦ Crear cobro
A receber ¦ Incoming ¦ Por recibir
Reserva de imposto ¦ Tax reserve ¦ Reserva de impuestos
Estimativa, nada é retido ¦ Estimate, nothing is withheld ¦ Estimación, no se retiene nada
Desempenho ¦ Performance ¦ Rendimiento
Medida do gráfico ¦ Chart metric ¦ Medida del gráfico
Total vendido ¦ Total sold ¦ Total vendido
Período anterior ¦ Previous period ¦ Período anterior
De onde vem e para onde vai cada venda ¦ Where each sale comes from and goes to ¦ De dónde viene y a dónde va cada venta
Relatório ¦ Report ¦ Informe
Nenhuma venda no período ¦ No sales in this period ¦ Sin ventas en el período
Assim que cair a primeira, ela aparece aqui na hora. ¦ The first one shows up here right away. ¦ La primera aparece aquí al instante.
Comprador não informado ¦ Buyer not provided ¦ Comprador no informado
Indicadores indisponíveis ¦ Figures unavailable ¦ Indicadores no disponibles
Não foi possível consultar as vendas. ¦ Could not load your sales. ¦ No se pudieron consultar las ventas.
Não foi possível converter todos os valores na moeda escolhida. ¦ Could not convert every amount to the chosen currency. ¦ No se pudieron convertir todos los valores a la moneda elegida.
Tentar de novo ¦ Try again ¦ Intentar de nuevo
Vendas indisponíveis agora. ¦ Sales unavailable right now. ¦ Ventas no disponibles ahora.
Carregando… ¦ Loading… ¦ Cargando…
Paga ¦ Paid ¦ Pagada
Pago ¦ Paid ¦ Pagado
Pendente ¦ Pending ¦ Pendiente
Aprovada ¦ Approved ¦ Aprobada
Recusada ¦ Declined ¦ Rechazada
Estornada ¦ Refunded ¦ Reembolsada
Reembolsada ¦ Refunded ¦ Reembolsada
Contestada ¦ Disputed ¦ Disputada
Controle da apresentação ¦ Presentation controls ¦ Control de la presentación
Recolher o controle da apresentação ¦ Collapse presentation controls ¦ Contraer el control de la presentación
Abrir o controle da apresentação ¦ Open presentation controls ¦ Abrir el control de la presentación
Fazer cair uma venda agora ¦ Make a sale land now ¦ Hacer entrar una venta ahora
Ajustes da apresentação ¦ Presentation settings ¦ Ajustes de la presentación
Voltar aos meus números ¦ Back to my numbers ¦ Volver a mis números
Pausada ¦ Paused ¦ Pausada
Avisos ligados ¦ Alerts on ¦ Avisos activados
Cada venda aparece aqui na hora em que acontece. ¦ Every sale shows up here the moment it happens. ¦ Cada venta aparece aquí en el momento en que ocurre.
Movimento ¦ Activity ¦ Movimiento
Pix ¦ Pix ¦ Pix
Cartão ¦ Card ¦ Tarjeta
cartão ¦ card ¦ tarjeta
Boleto ¦ Boleto ¦ Boleto
Transferência ¦ Bank transfer ¦ Transferencia
Seu produto ¦ Your product ¦ Tu producto
Outras formas ¦ Other methods ¦ Otras formas
Outros produtos ¦ Other products ¦ Otros productos
Carregando contestações ¦ Loading disputes ¦ Cargando disputas
Aguardando resposta ¦ Awaiting response ¦ Esperando respuesta
Ganhas ¦ Won ¦ Ganadas
Perdidas ¦ Lost ¦ Perdidas
Aguardando envio ¦ Awaiting shipment ¦ Esperando envío
Em preparação ¦ Preparing ¦ En preparación
Devolvido ¦ Returned ¦ Devuelto
Carregando encomendas ¦ Loading orders ¦ Cargando pedidos
Nenhuma encomenda ainda ¦ No orders yet ¦ Aún no hay pedidos
Pedidos pagos de produtos físicos com frete aparecem aqui para você enviar. ¦ Paid orders of physical products with shipping show up here for you to send. ¦ Los pedidos pagados de productos físicos con envío aparecen aquí para que los envíes.
confirmadas hoje ¦ confirmed today ¦ confirmadas hoy
total global ¦ global total ¦ total global
destinos ativos ¦ active destinations ¦ destinos activos
no momento ¦ right now ¦ en este momento
última hora ¦ last hour ¦ última hora
Nova compra concluída ¦ New purchase completed ¦ Nueva compra completada
Confirmada ¦ Confirmed ¦ Confirmada
Venda confirmada ¦ Sale confirmed ¦ Venta confirmada
Transação processada ¦ Transaction processed ¦ Transacción procesada
Pagamento aprovado ¦ Payment approved ¦ Pago aprobado
América do Norte ¦ North America ¦ América del Norte
América do Sul ¦ South America ¦ América del Sur
América ¦ America ¦ América
Europa ¦ Europe ¦ Europa
Ásia ¦ Asia ¦ Asia
África ¦ Africa ¦ África
Oceania ¦ Oceania ¦ Oceanía
Norte ¦ North ¦ Norte
Sul ¦ South ¦ Sur
Brasil ¦ Brazil ¦ Brasil
Irlanda ¦ Ireland ¦ Irlanda
Portugal ¦ Portugal ¦ Portugal
Espanha ¦ Spain ¦ España
França ¦ France ¦ Francia
Alemanha ¦ Germany ¦ Alemania
Holanda ¦ Netherlands ¦ Países Bajos
Itália ¦ Italy ¦ Italia
Áustria ¦ Austria ¦ Austria
Estados Unidos ¦ United States ¦ Estados Unidos
Lisboa ¦ Lisbon ¦ Lisboa
Madri ¦ Madrid ¦ Madrid
Berlim ¦ Berlin ¦ Berlín
Amsterdã ¦ Amsterdam ¦ Ámsterdam
Milão ¦ Milan ¦ Milán
Viena ¦ Vienna ¦ Viena
Cartões e saldo ¦ Cards and balance ¦ Tarjetas y saldo
Esconder os valores ¦ Hide amounts ¦ Ocultar valores
Mostrar os valores ¦ Show amounts ¦ Mostrar valores
Disponível ¦ Available ¦ Disponible
No período ¦ In this period ¦ En el período
Agenda da semana ¦ This week's schedule ¦ Agenda de la semana
Depois disso ¦ After that ¦ Después de eso
Saldos, repasses, extrato, cobranças, taxas e impostos da operação. ¦ Balances, payouts, statement, charges, fees and taxes. ¦ Saldos, transferencias, extracto, cobros, tarifas e impuestos.
Impostos ¦ Taxes ¦ Impuestos
Adicionar cartão ¦ Add card ¦ Añadir tarjeta
Meus cartões ¦ My cards ¦ Mis tarjetas
Guardando… ¦ Saving… ¦ Guardando…
Pronto para o próximo repasse ¦ Ready for the next payout ¦ Listo para la próxima transferencia
Vendas ainda em liberação ¦ Sales still being released ¦ Ventas aún por liberar
Total vendido no período ¦ Total sold in the period ¦ Total vendido en el período
Vendas em liberação ¦ Sales being released ¦ Ventas por liberar
Vendas líquidas ¦ Net sales ¦ Ventas netas
No período escolhido ¦ In the chosen period ¦ En el período elegido
Descontadas das vendas ¦ Deducted from sales ¦ Descontadas de las ventas
Agenda e repasses ¦ Schedule and payouts ¦ Agenda y pagos
Sacar ¦ Withdraw ¦ Retirar
Recebido em 7 dias ¦ Received in 7 days ¦ Recibido en 7 días
Libera para sacar nesta semana ¦ Ready to withdraw this week ¦ Se libera para retirar esta semana
Quando uma venda ficar para liberar, o dia aparece aqui. ¦ When a sale is due for release, its day shows here. ¦ Cuando una venta quede por liberar, el día aparece aquí.
Hoje ¦ Today ¦ Hoy
Ontem ¦ Yesterday ¦ Ayer
Amanhã ¦ Tomorrow ¦ Mañana
Entrada ¦ Incoming ¦ Entrada
Recebendo ¦ Receiving ¦ Recibiendo
Diário ¦ Daily ¦ Diario
Em trânsito ¦ In transit ¦ En tránsito
repasses ¦ payouts ¦ transferencias
Nenhum repasse ainda. Assim que houver saldo disponível, a Stripe envia automaticamente. ¦ No payouts yet. As soon as there is available balance, Stripe sends it automatically. ¦ Aún no hay transferencias. En cuanto haya saldo disponible, Stripe lo envía automáticamente.
dia ¦ day ¦ día
Enviar cobrança ¦ Send charge ¦ Enviar cobro
Em aberto ¦ Open ¦ Pendiente
Recebido ¦ Received ¦ Recibido
Carregando cobranças ¦ Loading charges ¦ Cargando cobros
Carregando taxas ¦ Loading fees ¦ Cargando tarifas
Na hora ¦ Instantly ¦ Al instante
Até 180 dias ¦ Up to 180 days ¦ Hasta 180 días
Até 90 dias ¦ Up to 90 days ¦ Hasta 90 días
Até 30 dias ¦ Up to 30 days ¦ Hasta 30 días
Até 1 dia útil após o pagamento ¦ Up to 1 business day after payment ¦ Hasta 1 día hábil después del pago
Quanto separar de cada venda para pagar seus impostos, e o relatório do mês para o contador. ¦ How much to set aside from each sale for taxes, and the monthly report for your accountant. ¦ Cuánto apartar de cada venta para pagar tus impuestos y el informe del mes para tu contador.
Carregando impostos ¦ Loading taxes ¦ Cargando impuestos
Regime da empresa ¦ Company tax regime ¦ Régimen de la empresa
Porcentagem de reserva ¦ Reserve percentage ¦ Porcentaje de reserva
Reservar de cada venda (%) ¦ Reserve from each sale (%) ¦ Reservar de cada venta (%)
Imposto fixo mensal (DAS), igual em todo mês. Use a reserva só se quiser guardar o valor do DAS aos poucos. ¦ Fixed monthly tax (DAS), the same every month. Use the reserve only if you want to save for the DAS little by little. ¦ Impuesto fijo mensual (DAS), igual todos los meses. Usa la reserva solo si quieres ahorrar el DAS poco a poco.
Relatório para o contador ¦ Report for your accountant ¦ Informe para el contador
Vendido no período ¦ Sold in the period ¦ Vendido en el período
Reservar para imposto ¦ Reserve for taxes ¦ Reservar para impuestos
Já descontada das vendas. ¦ Already deducted from sales. ¦ Ya descontada de las ventas.
Líquido após imposto ¦ Net after tax ¦ Neto después de impuestos
O que sobra de fato para você. ¦ What is actually left for you. ¦ Lo que realmente te queda.
Reserva por venda ¦ Reserve per sale ¦ Reserva por venta
Reservar ¦ Reserve ¦ Reservar
O dinheiro não fica retido. ¦ The money is not held. ¦ El dinero no queda retenido.
O valor de cada venda vai inteiro para sua conta na Stripe. A reserva mostra quanto separar; o imposto é pago pela guia (DAS ou DARF) no seu CNPJ. ¦ The full amount of each sale goes to your Stripe account. The reserve shows how much to set aside; the tax is paid through the DAS or DARF slip under your CNPJ. ¦ El valor de cada venta va completo a tu cuenta de Stripe. La reserva muestra cuánto apartar; el impuesto se paga con la guía (DAS o DARF) de tu CNPJ.
Split payment (Reforma Tributária). ¦ Split payment (Brazilian tax reform). ¦ Split payment (reforma tributaria de Brasil).
O recolhimento automático de IBS e CBS no pagamento está previsto para começar em 2027, de forma gradual, entre empresas. Quando for liberado pela Receita e pela Stripe, os dados fiscais dos seus produtos já estarão prontos. Confirme regime e porcentagem com seu contador. ¦ Automatic IBS and CBS collection at payment is expected to start in 2027, gradually, between companies. Once the tax authority and Stripe release it, your products' tax data will be ready. Confirm regime and percentage with your accountant. ¦ La recaudación automática de IBS y CBS en el pago está prevista para 2027, de forma gradual, entre empresas. Cuando la libere la autoridad fiscal y Stripe, los datos fiscales de tus productos ya estarán listos. Confirma régimen y porcentaje con tu contador.
Placa anterior ¦ Previous award ¦ Placa anterior
Próxima placa ¦ Next award ¦ Próxima placa
Placa conquistada ¦ Award earned ¦ Placa conseguida
Cada marca de vendas vira uma placa sua. ¦ Every sales milestone becomes your award. ¦ Cada meta de ventas se convierte en tu placa.
Já vendido ¦ Sold so far ¦ Ya vendido
Placas ¦ Awards ¦ Placas
Previsão ¦ Forecast ¦ Previsión
1 mês ¦ 1 month ¦ 1 mes
Ver como vai ser ¦ See how it will look ¦ Ver cómo será
Como vai ser ¦ Preview ¦ Cómo será
Rever a conquista ¦ Watch it again ¦ Ver de nuevo
Meta desta placa: R$ ¦ Goal for this award: R$ ¦ Meta de esta placa: R$
em vendas aprovadas. ¦ in approved sales. ¦ en ventas aprobadas.
Faltam ¦ To go: ¦ Faltan
Lucro líquido ¦ Net profit ¦ Ganancia neta
Resultado líquido ¦ Net result ¦ Resultado neto
Faturamento no período ¦ Revenue in the period ¦ Facturación en el período
Vendas no período ¦ Sales in the period ¦ Ventas en el período
Mais vendidos ¦ Best sellers ¦ Más vendidos
Métrica do gráfico ¦ Chart metric ¦ Métrica del gráfico
Seus produtos aparecem aqui conforme vendem. ¦ Your products show up here as they sell. ¦ Tus productos aparecen aquí a medida que se venden.
Carregando carrinhos ¦ Loading carts ¦ Cargando carritos
Valor não recuperado (R$) ¦ Unrecovered amount (R$) ¦ Valor no recuperado (R$)
Pagamentos recusados ¦ Declined payments ¦ Pagos rechazados
Nenhum carrinho abandonado ¦ No abandoned carts ¦ Sin carritos abandonados
Quando alguém iniciar o pagamento e não concluir, aparece aqui. ¦ When someone starts paying and doesn't finish, it shows up here. ¦ Cuando alguien inicie el pago y no lo termine, aparece aquí.
Total vendido por afiliados ¦ Total sold by affiliates ¦ Total vendido por afiliados
Vendas com afiliado ¦ Affiliate sales ¦ Ventas con afiliado
Afiliados com venda ¦ Affiliates with sales ¦ Afiliados con ventas
Fechar aviso ¦ Close alert ¦ Cerrar aviso
Carregando indicações ¦ Loading referrals ¦ Cargando referidos
Não foi possível gerar seu link de indicação. ¦ Could not create your referral link. ¦ No se pudo generar tu enlace de referido.
Total vendido pelos indicados ¦ Total sold by referrals ¦ Total vendido por los referidos
Vendas com comissão ¦ Sales with commission ¦ Ventas con comisión
Indicados com venda ¦ Referrals with sales ¦ Referidos con ventas
Comissão no período ¦ Commission in the period ¦ Comisión en el período
Comissão já paga ¦ Commission already paid ¦ Comisión ya pagada
Vendedores indicados ¦ Referred sellers ¦ Vendedores referidos
Filtrar por Produto(s) ¦ Filter by product(s) ¦ Filtrar por producto(s)
Receita recorrente mensal ¦ Monthly recurring revenue ¦ Ingresos recurrentes mensuales
Ciclos pagos ¦ Paid cycles ¦ Ciclos pagados
Mentoria ¦ Mentoring ¦ Mentoría
Produto de demonstração. ¦ Demo product. ¦ Producto de demostración.
Fundo com foto, GIF ou vídeo ¦ Background with photo, GIF or video ¦ Fondo con foto, GIF o video
Checkout principal ¦ Main checkout ¦ Checkout principal
Publicado ¦ Published ¦ Publicado
Carregando links ¦ Loading links ¦ Cargando enlaces
Ativos agora ¦ Active now ¦ Activos ahora
Usos em vendas aprovadas ¦ Uses in approved sales ¦ Usos en ventas aprobadas
Agendado ¦ Scheduled ¦ Programado
Expirado ¦ Expired ¦ Vencido
Esgotado ¦ Used up ¦ Agotado
Carregando cupons ¦ Loading coupons ¦ Cargando cupones
Nenhum cupom criado ¦ No coupons yet ¦ Ningún cupón creado
Crie cupons na aba Cupons de cada produto. ¦ Create coupons in each product's Coupons tab. ¦ Crea cupones en la pestaña Cupones de cada producto.
Carregando fretes ¦ Loading shipping ¦ Cargando envíos
Nenhum frete cadastrado ¦ No shipping options yet ¦ Ningún envío registrado
Cadastre um frete para vender produtos físicos com entrega. ¦ Add a shipping option to sell physical products. ¦ Registra un envío para vender productos físicos con entrega.
Documentação ¦ Documentation ¦ Documentación
Carregando integrações ¦ Loading integrations ¦ Cargando integraciones
Seções das configurações ¦ Settings sections ¦ Secciones de ajustes
Nome, foto e idioma ¦ Name, photo and language ¦ Nombre, foto e idioma
Dados da verificação ¦ Verification details ¦ Datos de verificación
Convites e acessos ¦ Invites and access ¦ Invitaciones y accesos
Verificação em duas etapas e sessões ¦ Two-step verification and sessions ¦ Verificación en dos pasos y sesiones
Aparência e preferências ¦ Appearance and preferences ¦ Apariencia y preferencias
Tema, idioma e navegação ¦ Theme, language and navigation ¦ Tema, idioma y navegación
Avisos de venda e lembretes ¦ Sale alerts and reminders ¦ Avisos de venta y recordatorios
Som da venda e voz ¦ Sale sound and voice ¦ Sonido de venta y voz
Instalar no celular e no computador ¦ Install on phone and computer ¦ Instalar en el celular y la computadora
Avançado ¦ Advanced ¦ Avanzado
Painel para demonstrar vendas ¦ Panel to demonstrate sales ¦ Panel para mostrar ventas
Webhooks e conexões ¦ Webhooks and connections ¦ Webhooks y conexiones
Restaurar dados locais ¦ Restore local data ¦ Restaurar datos locales
Salvar nome ¦ Save name ¦ Guardar nombre
Filtrar notificações ¦ Filter notifications ¦ Filtrar notificaciones
Todas ¦ All ¦ Todas
Não lidas ¦ Unread ¦ No leídas
Arquivadas ¦ Archived ¦ Archivadas
Preencha os dados e envie os documentos para iniciar a análise. ¦ Fill in your details and send the documents to start the review. ¦ Completa los datos y envía los documentos para iniciar el análisis.
Documento de identidade (frente) ¦ ID document (front) ¦ Documento de identidad (frente)
Documento de identidade (verso) ¦ ID document (back) ¦ Documento de identidad (reverso)
RG ou CNH — frente, legível, sem cortes. ¦ RG or CNH, front, readable, uncropped. ¦ RG o CNH, frente, legible, sin cortes.
RG ou CNH — verso. ¦ RG or CNH, back. ¦ RG o CNH, reverso.
Comprovante de endereço ¦ Proof of address ¦ Comprobante de domicilio
Conta de consumo ou similar dos últimos 90 dias. ¦ Utility bill or similar from the last 90 days. ¦ Factura de servicios o similar de los últimos 90 días.
Carregando afiliados… ¦ Loading affiliates… ¦ Cargando afiliados…
Contagem para o encerramento ¦ Countdown to the end ¦ Cuenta regresiva para el cierre
Encerrada ¦ Ended ¦ Finalizada
Alcance a meta, avance no ranking e dispute os principais prêmios da competição ¦ Reach the goal, climb the ranking and compete for the top prizes ¦ Alcanza la meta, sube en el ranking y compite por los premios principales
Dias ¦ Days ¦ Días
Seg ¦ Sec ¦ Seg
Posição disponível ¦ Open spot ¦ Posición disponible
Aguardando participante elegível ¦ Waiting for an eligible participant ¦ Esperando participante elegible
1º lugar ¦ 1st place ¦ 1.er lugar
A campanha foi encerrada. ¦ The campaign has ended. ¦ La campaña finalizó.
Publicados ¦ Published ¦ Publicados
Elegíveis ¦ Eligible ¦ Elegibles
Bloqueados ¦ Blocked ¦ Bloqueados
Preparando seu espaço Social… ¦ Preparing your Social space… ¦ Preparando tu espacio Social…
Itens salvos ¦ Saved items ¦ Guardados
Nenhuma publicação ainda. ¦ No posts yet. ¦ Aún no hay publicaciones.
Seja a primeira pessoa a compartilhar algo com a comunidade. ¦ Be the first to share something with the community. ¦ Sé la primera persona en compartir algo con la comunidad.
O que apresentar ¦ What to present ¦ Qué presentar
Receber em ¦ Get paid in ¦ Recibir en
Produtos que vendem na apresentação ¦ Products sold in the presentation ¦ Productos que se venden en la presentación
Valores prontos ¦ Preset amounts ¦ Valores listos
Dias anteriores ¦ Previous days ¦ Días anteriores
Exemplo dos últimos 7 dias ¦ Example of the last 7 days ¦ Ejemplo de los últimos 7 días
Até quando voltar ¦ How far back ¦ Hasta cuándo volver
Crescer até hoje ¦ Grow up to today ¦ Crecer hasta hoy
Desligado ¦ Off ¦ Apagado
Ligado ¦ On ¦ Encendido
Liberar para sacar ¦ Release for withdrawal ¦ Liberar para retirar
Tempo exato ¦ Exact timing ¦ Tiempo exacto
Avisar cada venda ¦ Alert on every sale ¦ Avisar cada venta
Abrir a ilha no topo ¦ Open the island at the top ¦ Abrir la isla arriba
Mostre o SphexPay funcionando, sem mexer nas suas vendas reais. ¦ Show SphexPay in action without touching your real sales. ¦ Muestra SphexPay funcionando, sin tocar tus ventas reales.
Painel ¦ Dashboard ¦ Panel
Vendido ¦ Sold ¦ Vendido
para a próxima venda ¦ until the next sale ¦ para la próxima venta
Cair agora ¦ Drop now ¦ Que entre ahora
Ver o painel ¦ View dashboard ¦ Ver el panel
O que você muda aqui muda no app do iPhone também, e as vendas caem juntas nos dois. ¦ What you change here also changes in the iPhone app, and sales land in both at the same time. ¦ Lo que cambias aquí cambia también en la app del iPhone, y las ventas entran juntas en los dos.
O que você muda aqui muda no site também, e as vendas caem juntas nos dois. ¦ What you change here also changes on the website, and sales land in both at the same time. ¦ Lo que cambias aquí cambia también en el sitio, y las ventas entran juntas en los dos.
Real ¦ Real ¦ Real
Euro ¦ Euro ¦ Euro
Dólar ¦ Dollar ¦ Dólar
Pix, cartão e boleto ¦ Pix, card and boleto ¦ Pix, tarjeta y boleto
Cartão, Apple Pay e transferência ¦ Card, Apple Pay and bank transfer ¦ Tarjeta, Apple Pay y transferencia
São os produtos cadastrados na sua conta. ¦ These are the products in your account. ¦ Son los productos registrados en tu cuenta.
Exemplos. Cadastre um produto e ele entra no lugar. ¦ Examples. Add a product and it takes their place. ¦ Ejemplos. Registra un producto y ocupará su lugar.
Hoje começa com ¦ Today starts with ¦ Hoy empieza con
Começar com ¦ Start with ¦ Empezar con
Zero ¦ Zero ¦ Cero
1 mil ¦ 1K ¦ 1 mil
10 mil ¦ 10K ¦ 10 mil
100 mil ¦ 100K ¦ 100 mil
Recomeçar com esse valor ¦ Restart with this amount ¦ Reiniciar con ese valor
Aplicar e recomeçar ¦ Apply and restart ¦ Aplicar y reiniciar
Ontem, semana passada e mês passado nos gráficos ¦ Yesterday, last week and last month in the charts ¦ Ayer, la semana pasada y el mes pasado en los gráficos
Cada dia, de ¦ Each day, from ¦ Cada día, de
até ¦ to ¦ a
60 dias ¦ 60 days ¦ 60 días
Os dias mais novos vendem mais ¦ Recent days sell more ¦ Los días más recientes venden más
Cada dia recebe um valor próprio, perto do que você escolheu. Nenhum se repete. ¦ Each day gets its own amount, close to what you chose. None repeats. ¦ Cada día recibe un valor propio, cerca de lo que elegiste. Ninguno se repite.
Uma venda a cada ¦ One sale every ¦ Una venta cada
Valor das vendas ¦ Sale amounts ¦ Valor de las ventas
Próxima placa em ¦ Next award in ¦ Próxima placa en
Em 2 dias ¦ In 2 days ¦ En 2 días
Durante a semana ¦ Over the week ¦ Durante la semana
Na semana ¦ Over the week ¦ En la semana
O Pix cai na hora. Cartão e boleto entram na agenda do Financeiro. ¦ Pix is instant. Card and boleto go to the Finance schedule. ¦ El Pix entra al instante. Tarjeta y boleto van a la agenda de Finanzas.
O Apple Pay cai na hora. Cartão e transferência entram na agenda do Financeiro. ¦ Apple Pay is instant. Card and transfer go to the Finance schedule. ¦ Apple Pay entra al instante. Tarjeta y transferencia van a la agenda de Finanzas.
Desligado, varia um pouco ¦ When off, it varies a little ¦ Apagado, varía un poco
Suas vendas reais ficam guardadas e voltam quando você sair. A apresentação termina sozinha depois de 24 horas sem uso. ¦ Your real sales are kept and return when you leave. The presentation ends by itself after 24 hours without use. ¦ Tus ventas reales quedan guardadas y vuelven al salir. La presentación termina sola tras 24 horas sin uso.
Esta apresentação chegou ao limite de vendas. Recomece para continuar. ¦ This presentation reached the sales limit. Restart to continue. ¦ Esta presentación llegó al límite de ventas. Reinicia para continuar.
Só notificações ¦ Notifications only ¦ Solo notificaciones
O painel inteiro ao vivo ¦ The whole dashboard live ¦ Todo el panel en vivo
O app inteiro ao vivo ¦ The whole app live ¦ Toda la app en vivo
Avisos enviados ¦ Alerts sent ¦ Avisos enviados
Começar ¦ Start ¦ Empezar
Continuar ¦ Continue ¦ Continuar
Pausar ¦ Pause ¦ Pausar
Ao vivo ¦ Live ¦ En vivo
Mandar um agora ¦ Send one now ¦ Enviar uno ahora
Quantidade ¦ Amount ¦ Cantidad
Ritmo dos avisos ¦ Alert pace ¦ Ritmo de los avisos
Por segundo ¦ Per second ¦ Por segundo
Por minuto ¦ Per minute ¦ Por minuto
Por hora ¦ Per hour ¦ Por hora
Onde aparece ¦ Where it shows ¦ Dónde aparece
Notificação ¦ Notification ¦ Notificación
Ilha ¦ Island ¦ Isla
As duas ¦ Both ¦ Las dos
O que avisar ¦ What to alert ¦ Qué avisar
Venda aprovada ¦ Sale approved ¦ Venta aprobada
Venda aprovada no Pix ¦ Sale approved by Pix ¦ Venta aprobada por Pix
Venda aprovada no Cartão ¦ Sale approved by card ¦ Venta aprobada con tarjeta
Venda aprovada no Boleto ¦ Sale approved by boleto ¦ Venta aprobada por boleto
Venda aprovada no Apple Pay ¦ Sale approved by Apple Pay ¦ Venta aprobada con Apple Pay
Venda aprovada por transferência ¦ Sale approved by bank transfer ¦ Venta aprobada por transferencia
Pix gerado ¦ Pix created ¦ Pix generado
Boleto gerado ¦ Boleto created ¦ Boleto generado
Pagamento iniciado ¦ Payment started ¦ Pago iniciado
Venda pendente ¦ Sale pending ¦ Venta pendiente
Meta do dia ¦ Daily goal ¦ Meta del día
Você chegou lá ¦ You made it ¦ Lo lograste
Saque enviado ¦ Withdrawal sent ¦ Retiro enviado
Saque ¦ Withdrawal ¦ Retiro
A caminho do banco ¦ On its way to the bank ¦ En camino al banco
Cartão recusado ¦ Card declined ¦ Tarjeta rechazada
O cliente pode tentar de novo ¦ The customer can try again ¦ El cliente puede intentar de nuevo
Estorno ¦ Refund ¦ Reembolso
Valor devolvido ao cliente ¦ Amount returned to the customer ¦ Valor devuelto al cliente
Mensagem do dia ¦ Daily message ¦ Mensaje del día
Bom trabalho hoje ¦ Great work today ¦ Buen trabajo hoy
Confira o resultado do seu dia ¦ Check your results for the day ¦ Mira el resultado de tu día
Os avisos aparecem só nesta tela. Nenhuma notificação é enviada para clientes nem para outros aparelhos. ¦ Alerts show only on this screen. No notification is sent to customers or other devices. ¦ Los avisos aparecen solo en esta pantalla. No se envía ninguna notificación a clientes ni a otros dispositivos.
Convites e acessos ficam salvos na sua conta. ¦ Invites and access are saved to your account. ¦ Las invitaciones y accesos quedan guardados en tu cuenta.
Administrador ¦ Administrator ¦ Administrador
Vendas, clientes, encomendas, relatórios, assinaturas, afiliados e financeiro, e edita o catálogo (produtos, ofertas, checkouts, cupons, links e fretes). Não faz reembolso, cobrança, não exclui produto nem mexe em pagamentos, entrega, coprodução, conta e segurança. ¦ Sales, customers, orders, reports, subscriptions, affiliates and finance, and edits the catalog (products, offers, checkouts, coupons, links and shipping). Cannot refund, charge, delete products or change payments, delivery, co-production, account and security. ¦ Ventas, clientes, pedidos, informes, suscripciones, afiliados y finanzas, y edita el catálogo (productos, ofertas, checkouts, cupones, enlaces y envíos). No reembolsa, no cobra, no elimina productos ni cambia pagos, entrega, coproducción, cuenta y seguridad.
Vendas, contestações, clientes, relatórios, assinaturas, afiliados e financeiro (somente leitura). ¦ Sales, disputes, customers, reports, subscriptions, affiliates and finance (read only). ¦ Ventas, disputas, clientes, informes, suscripciones, afiliados y finanzas (solo lectura).
Vendas, clientes, carrinhos e encomendas, com atualização de envio. Sem reembolsos. ¦ Sales, customers, carts and orders, with shipping updates. No refunds. ¦ Ventas, clientes, carritos y pedidos, con actualización de envío. Sin reembolsos.
Criar convite ¦ Create invite ¦ Crear invitación
Carregando equipe ¦ Loading team ¦ Cargando equipo
Cor da carteira ¦ Wallet color ¦ Color de la cartera
Muda a carteira, os botões e os gráficos neste aparelho. ¦ Changes the wallet, buttons and charts on this device. ¦ Cambia la cartera, los botones y los gráficos en este dispositivo.
Azul ¦ Blue ¦ Azul
Vermelho ¦ Red ¦ Rojo
Carregando lembretes ¦ Loading reminders ¦ Cargando recordatorios
Venda aprovada! ¦ Sale approved! ¦ ¡Venta aprobada!
Sua comissão ¦ Your commission ¦ Tu comisión
Valor da venda ¦ Sale amount ¦ Valor de la venta
Valor recebido ¦ Amount received ¦ Valor recibido
Sem valor ¦ No amount ¦ Sin valor
Saldo ¦ Balance ¦ Saldo
Uma notificação será enviada imediatamente. ¦ A notification will be sent right away. ¦ Se enviará una notificación de inmediato.
Envio imediato. ¦ Sent immediately. ¦ Envío inmediato.
Este dispositivo ainda não está conectado ¦ This device is not connected yet ¦ Este dispositivo aún no está conectado
Misto ¦ Mixed ¦ Mixto
Alterna entre mensagens profissionais e de humor. ¦ Switches between professional and funny messages. ¦ Alterna entre mensajes profesionales y de humor.
Profissional ¦ Professional ¦ Profesional
Resumo direto do faturamento. ¦ A straight summary of your revenue. ¦ Resumen directo de la facturación.
Humor ¦ Funny ¦ Humor
Mensagens divertidas com o valor real. ¦ Fun messages with the real amount. ¦ Mensajes divertidos con el valor real.
Salvar lembretes ¦ Save reminders ¦ Guardar recordatorios
O volume e o modo silencioso são controlados também pelo dispositivo. ¦ Volume and silent mode are also controlled by the device. ¦ El volumen y el modo silencioso también los controla el dispositivo.
Voz feminina ¦ Female voice ¦ Voz femenina
Voz masculina ¦ Male voice ¦ Voz masculina
Navegador compatível ¦ Supported browser ¦ Navegador compatible
Aguardando voz do dispositivo ¦ Waiting for the device voice ¦ Esperando la voz del dispositivo
Ficam na sua conta e aparecem no site e no app do iPhone. ¦ They live in your account and show on the website and in the iPhone app. ¦ Quedan en tu cuenta y aparecen en el sitio y en la app del iPhone.
Use só a arte do cartão, sem número nem código de segurança. ¦ Use only the card's artwork, with no number or security code. ¦ Usa solo el diseño de la tarjeta, sin número ni código de seguridad.
Não consegui abrir essa imagem. Tente outra. ¦ Could not open that image. Try another one. ¦ No pude abrir esa imagen. Prueba otra.
Não deu para guardar agora. Confira a internet e tente de novo. ¦ Could not save right now. Check your connection and try again. ¦ No se pudo guardar ahora. Revisa tu conexión e intenta de nuevo.
Paleta de comandos ¦ Command palette ¦ Paleta de comandos
Buscar páginas, clientes, transações e produtos ¦ Search pages, customers, transactions and products ¦ Buscar páginas, clientes, transacciones y productos
Resultados da busca ¦ Search results ¦ Resultados de la búsqueda
Páginas ¦ Pages ¦ Páginas
Ações ¦ Actions ¦ Acciones
Abrir links de pagamento ¦ Open payment links ¦ Abrir enlaces de pago
Cobrar ¦ Charge ¦ Cobrar
Navegar ¦ Navigate ¦ Navegar
Esc Fechar ¦ Esc Close ¦ Esc Cerrar
Deslize para sacar ¦ Slide to withdraw ¦ Desliza para retirar
Enviando ao banco ¦ Sending to the bank ¦ Enviando al banco
Valor do saque ¦ Withdrawal amount ¦ Valor del retiro
Tudo ¦ All ¦ Todo
Pronto ¦ Done ¦ Listo
Disponível agora: ¦ Available now: ¦ Disponible ahora:
Último repasse, já no banco ¦ Last payout, already in the bank ¦ Última transferencia, ya en el banco
Fixados ¦ Pinned ¦ Fijados
`
export const textos=Object.fromEntries(LINHAS.trim().split('\n').map(l=>l.split(' ¦ ')).filter(p=>p.length===3).map(([p,en,es])=>[p.trim(),{'en-US':en.trim(),'es-ES':es.trim()}]))
const r=(re,en,es)=>[re,{'en-US':en,'es-ES':es}]
const MES={jan:['Jan','ene'],fev:['Feb','feb'],mar:['Mar','mar'],abr:['Apr','abr'],mai:['May','may'],jun:['Jun','jun'],jul:['Jul','jul'],ago:['Aug','ago'],set:['Sep','sep'],out:['Oct','oct'],nov:['Nov','nov'],dez:['Dec','dic']}
/** Textos com número, nome ou valor no meio. A primeira regra que servir vale. */
export const criaRegras=(dic=textos)=>{const t=(k,l)=>dic[k]?.[l]??k;return[
 r(/^Venda em (.+)$/,'Sale in $1','Venta en $1'),
 r(/^Olá, (.+)$/,'Hi, $1','Hola, $1'),
 r(/^(Bom dia|Boa tarde|Boa noite), (.+)\.$/,(a,n)=>t(a,'en-US')+', '+n+'.',(a,n)=>t(a,'es-ES')+', '+n+'.'),
 r(/^(\d+) segundos$/,'$1 seconds','$1 segundos'),r(/^1 minuto$/,'1 minute','1 minuto'),r(/^(\d+) minutos$/,'$1 minutes','$1 minutos'),
 r(/^(\d+)% do preço$/,'$1% of the price','$1% del precio'),
 r(/^([\d.,]+) (venda|vendas)$/,(n,p)=>n+(p==='venda'?' sale':' sales'),(n,p)=>n+(p==='venda'?' venta':' ventas')),
 r(/^([\d.,]+) (venda aprovada|vendas aprovadas)$/,(n,p)=>n+(p==='venda aprovada'?' approved sale':' approved sales'),(n,p)=>n+(p==='venda aprovada'?' venta aprobada':' ventas aprobadas')),
 r(/^(\d+) avisos? por (segundo|minuto|hora)$/,(n,u)=>n+(n==='1'?' alert per ':' alerts per ')+({segundo:'second',minuto:'minute',hora:'hour'})[u],(n,u)=>n+(n==='1'?' aviso por ':' avisos por ')+u),
 r(/^(.+) por mês$/,'$1 per month','$1 al mes'),
 r(/^há (\d+) ?(min|h|d|s)$/,'$1$2 ago','hace $1$2'),
 r(/^(Fixar|Desafixar|Recolher|Expandir|Sobre) (.+)$/,(a,n)=>({Fixar:'Pin',Desafixar:'Unpin',Recolher:'Collapse',Expandir:'Expand',Sobre:'About'})[a]+' '+t(n,'en-US'),(a,n)=>({Fixar:'Fijar',Desafixar:'Desfijar',Recolher:'Contraer',Expandir:'Expandir',Sobre:'Sobre'})[a]+' '+t(n,'es-ES')),
 r(/^(.+): (.+) no período\. Use as setas para ler cada ponto\.$/,(a,v)=>t(a,'en-US')+': '+v+' in the period. Use the arrows to read each point.',(a,v)=>t(a,'es-ES')+': '+v+' en el período. Usa las flechas para leer cada punto.'),
 r(/^(Pix|Cartão|Boleto|Transferência), (.+)$/,(a,v)=>t(a,'en-US')+', '+v,(a,v)=>t(a,'es-ES')+', '+v),
 r(/^Ver detalhes de (.+)$/,'See details of $1','Ver detalles de $1'),
 r(/^(Nova compra concluída|Venda confirmada|Transação processada|Pagamento aprovado) em (.+)$/,(a,l)=>t(a,'en-US')+' in '+t(l,'en-US'),(a,l)=>t(a,'es-ES')+' en '+t(l,'es-ES')),
 r(/^Venda · (.+)$/,'Sale · $1','Venta · $1'),
 r(/^(.+), conquistada$/,'$1, earned','$1, conseguida'),
 r(/^Progresso para (.+)$/,'Progress to $1','Progreso hacia $1'),
 r(/^Faturamento por data\. Maior: (.+) em (.+)\.$/,'Revenue by date. Highest: $1 on $2.','Facturación por fecha. Mayor: $1 el $2.'),
 r(/^Vendas por data\. Maior: (.+) em (.+)\.$/,(v,d)=>'Sales by date. Highest: '+v.replace(/vendas?/,'sales')+' on '+d+'.',(v,d)=>'Ventas por fecha. Mayor: '+v.replace(/vendas?/,'ventas')+' el '+d+'.'),
 r(/^Quando você passar de (.+) em vendas, esta placa é sua\.$/,'When you pass $1 in sales, this award is yours.','Cuando superes $1 en ventas, esta placa es tuya.'),
 r(/^(\d{1,2}) de (\p{L}{3})\.?$/u,(d,m)=>(MES[m]?.[0]??m)+' '+d,(d,m)=>d+' '+(MES[m]?.[1]??m)),
 r(/^(\d{1,2}) (jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)$/,(d,m)=>MES[m][0]+' '+d,(d,m)=>d+' '+MES[m][1]),
 r(/^Cartão (\d+)$/,'Card $1','Tarjeta $1'),r(/^Cartão (\d+) de (\d+)$/,'Card $1 of $2','Tarjeta $1 de $2'),r(/^Tirar o cartão (\d+)$/,'Remove card $1','Quitar la tarjeta $1'),
 r(/^(\d+) novos$/,'$1 new','$1 nuevos'),r(/^(\d+) afiliados$/,'$1 affiliates','$1 afiliados'),r(/^(\d+)% de cada venda$/,'$1% of each sale','$1% de cada venta'),
 r(/^(\d+) dispositivo\(s\) ativo\(s\)$/,'$1 active device(s)','$1 dispositivo(s) activo(s)'),r(/^(\d+) selecionado\(s\)$/,'$1 selected','$1 seleccionado(s)'),
 r(/^Valor: (.+)$/,'Amount: $1','Valor: $1'),r(/^· (Assinatura|Mentoria|E-book)$/,k=>'· '+({Assinatura:'Subscription',Mentoria:'Mentoring'}[k]??k),k=>'· '+({Assinatura:'Suscripción',Mentoria:'Mentoría'}[k]??k)),
 r(/^(.+) a caminho do banco$/,'$1 on its way to the bank','$1 en camino al banco'),
 r(/^Rumo ao (.+)$/,'On the way to the $1','Rumbo al $1'),
]}
