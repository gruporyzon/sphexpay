// Widgets (sempre em preto puro) e a Ilha Dinâmica do SphexPay.
import ActivityKit
import SwiftUI
import WidgetKit

// 0 = escura, 1 = viva, 2 = luz
func cores(_ tema: String?) -> [Color] {
    switch tema {
    case "verm":
        return [Color(red: 0.24, green: 0.03, blue: 0.04), Color(red: 0.90, green: 0.21, blue: 0.23), Color(red: 1.0, green: 0.48, blue: 0.36)]
    case "violeta":
        return [Color(red: 0.17, green: 0.05, blue: 0.53), Color(red: 0.50, green: 0.27, blue: 0.96), Color(red: 0.82, green: 0.55, blue: 1.0)]
    case "ouro":
        return [Color(red: 0.23, green: 0.15, blue: 0.03), Color(red: 0.70, green: 0.50, blue: 0.13), Color(red: 1.0, green: 0.82, blue: 0.48)]
    case "titanio":
        return [Color(red: 0.13, green: 0.15, blue: 0.18), Color(red: 0.44, green: 0.49, blue: 0.57), Color(red: 0.87, green: 0.91, blue: 0.95)]
    default:
        return [Color(red: 0.03, green: 0.07, blue: 0.72), Color(red: 0.17, green: 0.42, blue: 1.0), Color(red: 0.10, green: 0.71, blue: 1.0)]
    }
}

let cinza = Color(white: 0.58)
let verde = Color(red: 0.19, green: 0.82, blue: 0.35)

// Textos em inglês e espanhol; o que não estiver aqui aparece em português.
let traducoes: [String: (en: String, es: String)] = [
    "Transferência": ("Bank transfer", "Transferencia"), "Cartão": ("Card", "Tarjeta"),
    "Abra o app": ("Open the app", "Abre la app"), "Hoje": ("Today", "Hoy"), "SphexPay hoje": ("SphexPay today", "SphexPay hoy"),
    "As próximas vendas aparecem aqui": ("Your next sales show up here", "Las próximas ventas aparecen aquí"),
    "Últimos 7 dias": ("Last 7 days", "Últimos 7 días"), "Você chegou ao topo": ("You reached the top", "Llegaste a la cima"),
    "Saldo": ("Balance", "Saldo"), "A receber": ("Incoming", "Por recibir"), "Vendas": ("Sales", "Ventas"),
    "Última venda": ("Last sale", "Última venta"), "Últimas vendas": ("Latest sales", "Últimas ventas"), "Vendido hoje": ("Sold today", "Vendido hoy"),
    "Pago": ("Paid", "Pagado"), "Aguardando": ("Waiting", "Esperando"), "Enviado": ("Sent", "Enviado"), "Quase lá": ("Almost there", "Casi"),
    "Recusado": ("Declined", "Rechazado"), "Estornado": ("Refunded", "Reembolsado"), "Pagando": ("Paying", "Pagando")
]

func traduz(_ texto: String, _ idioma: String?) -> String {
    guard let t = traducoes[texto] else { return texto }
    if idioma == "en-US" { return t.en }
    if idioma == "es-ES" { return t.es }
    return texto
}

func reais(_ centavos: Double, _ moeda: String = "BRL", _ idioma: String? = nil) -> String {
    let f = NumberFormatter()
    f.numberStyle = .currency
    f.locale = Locale(identifier: (idioma ?? "pt-BR").replacingOccurrences(of: "-", with: "_"))
    f.currencyCode = moeda
    return f.string(from: NSNumber(value: centavos / 100)) ?? "R$ 0,00"
}

func simbolo(_ metodo: String) -> String {
    switch metodo {
    case "pix": return "bolt.fill"
    case "boleto": return "barcode"
    case "apple": return "iphone"
    case "transf": return "arrow.left.arrow.right"
    default: return "creditcard.fill"
    }
}

func nomeMetodo(_ metodo: String) -> String {
    switch metodo {
    case "pix": return "Pix"
    case "boleto": return "Boleto"
    case "apple": return "Apple Pay"
    case "transf": return "Transferência"
    default: return "Cartão"
    }
}

struct Entrada: TimelineEntry {
    let date: Date
    let resumo: SphexResumo?

    // passou da meia-noite: o vendido de ontem não aparece como se fosse de hoje
    var deHoje: Bool {
        guard let r = resumo else { return false }
        return Calendar.current.isDate(Date(timeIntervalSince1970: r.dia / 1000), inSameDayAs: date)
    }
    func dinheiro(_ v: Double) -> String {
        guard let r = resumo else { return "—" }
        return r.oculto ? "••••" : reais(v, r.moeda ?? "BRL", r.idioma)
    }
    var hoje: Double { return deHoje ? (resumo?.vendido ?? 0) : 0 }
    var ontem: Double { return deHoje ? (resumo?.ontem ?? 0) : (resumo?.vendido ?? 0) }
    func tr(_ texto: String) -> String { return traduz(texto, resumo?.idioma) }
    // no alto do widget: o nome dele ou, com números simulados, "Apresentação"
    func rot(_ texto: String) -> String {
        guard let m = resumo?.marca, !m.isEmpty else { return tr(texto) }
        return m
    }
    var valor: String { return resumo == nil ? tr("Abra o app") : dinheiro(hoje) }
    var vendas: Int { return deHoje ? (resumo?.vendas ?? 0) : 0 }
    var textoVendas: String {
        switch resumo?.idioma {
        case "en-US": return vendas == 1 ? "1 sale" : "\(vendas) sales"
        case "es-ES": return vendas == 1 ? "1 venta" : "\(vendas) ventas"
        default: return vendas == 1 ? "1 venda" : "\(vendas) vendas"
        }
    }
    var parte: Double {
        guard let r = resumo else { return 0 }
        guard r.meta > 0 else { return 1 }
        let base = r.base ?? 0
        return min(1, max(0, (r.total - base) / max(1, r.meta - base)))
    }
    var variacao: Int? {
        guard deHoje, ontem > 0 else { return nil }
        return Int(((hoje / ontem - 1) * 100).rounded())
    }
    // sete dias, o último é hoje; se virou o dia, a lista anda uma casa
    var semana: [Double] {
        let s = resumo?.semana ?? []
        guard s.count == 7 else { return Array(repeating: 0, count: 7) }
        return deHoje ? s : Array(s.dropFirst()) + [0]
    }
    var horas: [Double] {
        let h = resumo?.horas ?? []
        return deHoje && h.count == 12 ? h : Array(repeating: 0, count: 12)
    }
    var ultimas: [SphexResumo.Venda] { return resumo?.ultimas ?? [] }
    var tom: [Color] { return cores(resumo?.tema) }
}

struct Fonte: TimelineProvider {
    static let exemplo = SphexResumo(vendido: 0, vendas: 0, total: 0, meta: 1_000_000, placa: "Sphex 10K", tema: "azul", oculto: false,
                                     dia: Date().timeIntervalSince1970 * 1000)

    func placeholder(in context: Context) -> Entrada { return Entrada(date: Date(), resumo: Fonte.exemplo) }

    func getSnapshot(in context: Context, completion: @escaping (Entrada) -> Void) {
        completion(Entrada(date: Date(), resumo: SphexResumo.le() ?? Fonte.exemplo))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<Entrada>) -> Void) {
        let agora = Date()
        let r = SphexResumo.le()
        let amanha = Calendar.current.startOfDay(for: agora).addingTimeInterval(86_400)
        completion(Timeline(entries: [Entrada(date: agora, resumo: r), Entrada(date: amanha, resumo: r)], policy: .after(amanha.addingTimeInterval(60))))
    }
}

// MARK: - Peças

struct Marca: View {
    var altura: CGFloat
    var body: some View {
        Image("Marca").resizable().renderingMode(.template).scaledToFit().frame(height: altura)
    }
}

// Fundo preto puro em todos; no iOS 16 a margem é nossa, do 17 em diante é do sistema.
struct Preto<Dentro: View>: View {
    @Environment(\.widgetFamily) var familia
    @ViewBuilder var dentro: () -> Dentro
    var body: some View {
        if #available(iOS 17.0, *) {
            dentro().foregroundStyle(Color.white).containerBackground(for: .widget) { Color.black }
        } else if familia == .systemSmall || familia == .systemMedium || familia == .systemLarge {
            dentro().foregroundStyle(Color.white).padding(16).frame(maxWidth: .infinity, maxHeight: .infinity).background(Color.black)
        } else {
            dentro()
        }
    }
}

struct Rotulo: View {
    var texto: String
    var body: some View {
        Text(texto).font(.system(size: 13)).foregroundStyle(cinza).lineLimit(1)
    }
}

struct Numero: View {
    var texto: String
    var tamanho: CGFloat
    var body: some View {
        Text(texto).font(.system(size: tamanho, weight: .light)).monospacedDigit().tracking(-0.8).minimumScaleFactor(0.45).lineLimit(1)
    }
}

struct Delta: View {
    var valor: Int?
    var body: some View {
        if let v = valor {
            Text((v > 0 ? "+" : "") + "\(min(v, 999))%").font(.system(size: 12, weight: .medium))
                .foregroundStyle(v < 0 ? Color(red: 1, green: 0.41, blue: 0.38) : verde)
        }
    }
}

struct Barras: View {
    var valores: [Double]
    var tom: [Color]
    var vao: CGFloat
    var raio: CGFloat
    var soUltima: Bool
    var body: some View {
        let maior = max(valores.max() ?? 0, 1)
        GeometryReader { g in
            HStack(alignment: .bottom, spacing: vao) {
                ForEach(Array(valores.enumerated()), id: \.offset) { k, v in
                    RoundedRectangle(cornerRadius: raio, style: .continuous)
                        .fill(pintura(k, v))
                        .frame(height: max(4, g.size.height * CGFloat(v / maior)))
                }
            }
            .frame(maxHeight: .infinity, alignment: .bottom)
        }
    }

    func pintura(_ k: Int, _ v: Double) -> LinearGradient {
        let viva = soUltima ? k == valores.count - 1 : v > 0
        let c = viva ? [tom[2], tom[1]] : [Color(white: 0.18), Color(white: 0.14)]
        return LinearGradient(colors: c, startPoint: .top, endPoint: .bottom)
    }
}

struct Linha: View {
    var venda: SphexResumo.Venda
    var e: Entrada
    var body: some View {
        HStack(spacing: 10) {
            Image(systemName: simbolo(venda.m)).font(.system(size: 13)).foregroundStyle(e.tom[2]).frame(width: 20)
            Text(e.tr(nomeMetodo(venda.m))).font(.system(size: 14)).lineLimit(1)
            Text(Date(timeIntervalSince1970: venda.t / 1000), style: .time).font(.system(size: 12)).foregroundStyle(cinza)
            Spacer(minLength: 4)
            Text("+" + e.dinheiro(venda.c)).font(.system(size: 14)).monospacedDigit().foregroundStyle(verde).lineLimit(1).minimumScaleFactor(0.7)
        }
    }
}

struct Vazio: View {
    var e: Entrada
    var body: some View {
        Text(e.tr("As próximas vendas aparecem aqui")).font(.system(size: 13)).foregroundStyle(cinza).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }
}

// MARK: - Vendas de hoje

struct VistaHoje: View {
    @Environment(\.widgetFamily) var familia
    var e: Entrada

    var casa: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 6) {
                Rotulo(texto: e.rot("Hoje"))
                Delta(valor: e.variacao)
                Spacer(minLength: 0)
                Marca(altura: 17)
            }
            Numero(texto: e.valor, tamanho: familia == .systemSmall ? 27 : 38).padding(.top, 3)
            Barras(valores: e.horas, tom: e.tom, vao: 4, raio: 3, soUltima: false).padding(.vertical, 9)
            Rotulo(texto: e.textoVendas)
        }
    }

    @ViewBuilder var conteudo: some View {
        switch familia {
        case .accessoryCircular:
            Gauge(value: e.parte) { Marca(altura: 16) } currentValueLabel: { Text("\(Int(e.parte * 100))%") }
                .gaugeStyle(.accessoryCircularCapacity)
        case .accessoryInline:
            Text(e.rot("Hoje") + " " + e.valor)
        case .accessoryRectangular:
            VStack(alignment: .leading, spacing: 1) {
                Text(e.rot("SphexPay hoje")).font(.system(size: 12, weight: .medium)).opacity(0.7)
                Text(e.valor).font(.system(size: 19, weight: .semibold)).minimumScaleFactor(0.6).lineLimit(1)
                Text(e.textoVendas).font(.system(size: 12))
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        default:
            casa
        }
    }

    var body: some View { Preto { conteudo } }
}

struct SphexVendas: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "SphexVendas", provider: Fonte()) { e in VistaHoje(e: e) }
            .configurationDisplayName("Vendas de hoje")
            .description("Quanto você vendeu hoje, hora a hora.")
            .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular, .accessoryInline])
    }
}

// MARK: - Semana

struct Semana: View {
    var e: Entrada
    var body: some View {
        VStack(spacing: 6) {
            Barras(valores: e.semana, tom: e.tom, vao: 9, raio: 7, soUltima: true)
            HStack(spacing: 9) {
                ForEach(0..<7, id: \.self) { k in
                    Text(letra(k)).font(.system(size: 11)).foregroundStyle(k == 6 ? Color.white : cinza).frame(maxWidth: .infinity)
                }
            }
        }
    }

    func letra(_ k: Int) -> String {
        let d = Calendar.current.date(byAdding: .day, value: k - 6, to: e.date) ?? e.date
        let letras: [String]
        switch e.resumo?.idioma {
        case "en-US": letras = ["S", "M", "T", "W", "T", "F", "S"]
        case "es-ES": letras = ["D", "L", "M", "X", "J", "V", "S"]
        default: letras = ["D", "S", "T", "Q", "Q", "S", "S"]
        }
        return letras[Calendar.current.component(.weekday, from: d) - 1]
    }
}

struct SphexSemana: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "SphexSemana", provider: Fonte()) { e in
            Preto {
                VStack(alignment: .leading, spacing: 0) {
                    HStack {
                        Rotulo(texto: e.rot("Últimos 7 dias"))
                        Spacer(minLength: 0)
                        Marca(altura: 17)
                    }
                    Numero(texto: e.dinheiro(e.semana.reduce(0, +)), tamanho: 30)
                    Semana(e: e).padding(.top, 8)
                }
            }
        }
        .configurationDisplayName("Semana")
        .description("Seu faturamento dos últimos 7 dias em barras.")
        .supportedFamilies([.systemMedium])
    }
}

// MARK: - Próxima placa

struct SphexPlaca: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "SphexPlaca", provider: Fonte()) { e in
            Preto {
                VStack(spacing: 5) {
                    ZStack {
                        Circle().stroke(Color(white: 0.15), lineWidth: 7)
                        Circle().trim(from: 0, to: max(0.01, e.parte))
                            .stroke(AngularGradient(colors: [e.tom[1], e.tom[2]], center: .center, startAngle: .zero, endAngle: .degrees(360 * max(0.05, e.parte))),
                                    style: StrokeStyle(lineWidth: 7, lineCap: .round))
                            .rotationEffect(.degrees(-90))
                        Text("\(Int(e.parte * 100))%").font(.system(size: 19, weight: .light)).monospacedDigit()
                    }
                    .padding(4)
                    Text(e.resumo?.placa ?? "SphexPay").font(.system(size: 14, weight: .medium)).lineLimit(1)
                    Text(falta(e)).font(.system(size: 12)).foregroundStyle(cinza).lineLimit(1).minimumScaleFactor(0.7)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
        }
        .configurationDisplayName("Próxima placa")
        .description("Quanto falta para a sua próxima premiação.")
        .supportedFamilies([.systemSmall])
    }

    // o total e a placa são sempre em reais
    func falta(_ e: Entrada) -> String {
        guard let r = e.resumo else { return "Abra o app" }
        if let m = r.marca, !m.isEmpty { return m }
        if r.meta <= 0 { return e.tr("Você chegou ao topo") }
        let resta = r.oculto ? "••••" : reais(max(0, r.meta - r.total), "BRL", r.idioma)
        switch r.idioma {
        case "en-US": return resta + " to go"
        case "es-ES": return "faltan " + resta
        default: return "faltam " + resta
        }
    }
}

// MARK: - Carteira

// Contorno do bolso, igual ao da carteira do app: ombros altos e um recorte no meio.
struct Bolso: Shape {
    func path(in r: CGRect) -> Path {
        let w = r.width, h = r.height, m = w / 2, a = w * 0.13, b = w * 0.115, f = min(20, h * 0.2), c: CGFloat = min(22, h * 0.24)
        var p = Path()
        p.move(to: CGPoint(x: 0, y: c))
        p.addQuadCurve(to: CGPoint(x: c, y: 0), control: .zero)
        p.addLine(to: CGPoint(x: m - a - b, y: 0))
        p.addCurve(to: CGPoint(x: m - a + b * 0.3, y: f), control1: CGPoint(x: m - a - b * 0.42, y: 0), control2: CGPoint(x: m - a - b * 0.36, y: f))
        p.addLine(to: CGPoint(x: m + a - b * 0.3, y: f))
        p.addCurve(to: CGPoint(x: m + a + b, y: 0), control1: CGPoint(x: m + a + b * 0.36, y: f), control2: CGPoint(x: m + a + b * 0.42, y: 0))
        p.addLine(to: CGPoint(x: w - c, y: 0))
        p.addQuadCurve(to: CGPoint(x: w, y: c), control: CGPoint(x: w, y: 0))
        p.addLine(to: CGPoint(x: w, y: h - c))
        p.addQuadCurve(to: CGPoint(x: w - c, y: h), control: CGPoint(x: w, y: h))
        p.addLine(to: CGPoint(x: c, y: h))
        p.addQuadCurve(to: CGPoint(x: 0, y: h - c), control: CGPoint(x: 0, y: h))
        p.closeSubpath()
        return p
    }
}

struct VistaCarteira: View {
    @Environment(\.widgetFamily) var familia
    var e: Entrada

    func cartao(_ c: [Color], _ y: CGFloat, _ lado: CGFloat, _ g: CGSize) -> some View {
        RoundedRectangle(cornerRadius: 14, style: .continuous)
            .fill(LinearGradient(colors: c, startPoint: .bottomLeading, endPoint: .topTrailing))
            .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).stroke(Color.white.opacity(0.35), lineWidth: 0.7))
            .frame(width: g.width - lado * 2, height: g.height * 0.7)
            .offset(x: lado, y: y)
    }

    var body: some View {
        Preto {
            GeometryReader { g in
                ZStack(alignment: .topLeading) {
                    cartao([Color(white: 0.62), Color(white: 0.96)], 0, 14, g.size)
                    cartao([e.tom[0], e.tom[2]], 13, 7, g.size)
                    VStack(alignment: .leading, spacing: 0) {
                        Spacer(minLength: 0)
                        HStack(alignment: .bottom) {
                            VStack(alignment: .leading, spacing: 1) {
                                Text(e.rot("Saldo")).font(.system(size: 13)).foregroundStyle(Color.white.opacity(0.8))
                                Numero(texto: e.dinheiro(e.resumo?.saldo ?? 0), tamanho: familia == .systemSmall ? 25 : 32)
                            }
                            Spacer(minLength: 8)
                            if familia != .systemSmall {
                                VStack(alignment: .trailing, spacing: 1) {
                                    Text(e.tr("A receber")).font(.system(size: 13)).foregroundStyle(Color.white.opacity(0.8))
                                    Text(e.dinheiro(e.resumo?.receber ?? 0)).font(.system(size: 17)).monospacedDigit().lineLimit(1).minimumScaleFactor(0.6)
                                }
                            }
                        }
                    }
                    .padding(13)
                    .frame(width: g.size.width, height: max(40, g.size.height - 36))
                    .background(
                        Bolso().fill(LinearGradient(colors: [e.tom[1].opacity(0.82), e.tom[0].opacity(0.96)], startPoint: .top, endPoint: .bottom))
                            .overlay(Bolso().fill(LinearGradient(colors: [Color.white.opacity(0.26), Color.white.opacity(0)], startPoint: .top, endPoint: .center)))
                            .overlay(Bolso().stroke(LinearGradient(colors: [Color.white.opacity(0.85), Color.white.opacity(0.15)], startPoint: .topLeading, endPoint: .bottomTrailing), lineWidth: 0.9))
                    )
                    .offset(y: 36)
                }
            }
        }
    }
}

struct SphexCarteira: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "SphexCarteira", provider: Fonte()) { e in VistaCarteira(e: e) }
            .configurationDisplayName("Carteira")
            .description("Seu saldo na carteira de vidro.")
            .supportedFamilies([.systemSmall, .systemMedium])
    }
}

// MARK: - Últimas vendas

struct VistaUltimas: View {
    @Environment(\.widgetFamily) var familia
    var e: Entrada

    var body: some View {
        Preto {
            if familia == .systemSmall {
                VStack(alignment: .leading, spacing: 0) {
                    Rotulo(texto: e.rot("Última venda"))
                    if let v = e.ultimas.first {
                        Image(systemName: simbolo(v.m)).font(.system(size: 16, weight: .medium)).frame(width: 38, height: 38)
                            .background(Circle().fill(LinearGradient(colors: [e.tom[2], e.tom[1]], startPoint: .topLeading, endPoint: .bottomTrailing)))
                            .padding(.top, 10)
                        Spacer(minLength: 4)
                        Numero(texto: "+" + e.dinheiro(v.c), tamanho: 25)
                        HStack(spacing: 4) {
                            Text(e.tr(nomeMetodo(v.m)))
                            Text(Date(timeIntervalSince1970: v.t / 1000), style: .time)
                        }
                        .font(.system(size: 12)).foregroundStyle(cinza).lineLimit(1)
                    } else {
                        Vazio(e: e)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            } else {
                VStack(alignment: .leading, spacing: 0) {
                    HStack {
                        Rotulo(texto: e.rot("Últimas vendas"))
                        Spacer(minLength: 0)
                        Marca(altura: 17)
                    }
                    if e.ultimas.isEmpty { Vazio(e: e) }
                    ForEach(Array(e.ultimas.prefix(3).enumerated()), id: \.offset) { _, v in
                        Linha(venda: v, e: e).frame(maxHeight: .infinity)
                    }
                }
            }
        }
    }
}

struct SphexUltimas: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "SphexUltimas", provider: Fonte()) { e in VistaUltimas(e: e) }
            .configurationDisplayName("Últimas vendas")
            .description("As vendas mais recentes, com valor e hora.")
            .supportedFamilies([.systemSmall, .systemMedium])
    }
}

// MARK: - Painel completo

struct SphexPainel: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "SphexPainel", provider: Fonte()) { e in
            Preto {
                VStack(alignment: .leading, spacing: 0) {
                    HStack(spacing: 6) {
                        Rotulo(texto: e.rot("Vendido hoje"))
                        Delta(valor: e.variacao)
                        Spacer(minLength: 0)
                        Marca(altura: 20)
                    }
                    Numero(texto: e.valor, tamanho: 40)
                    Semana(e: e).padding(.vertical, 10)
                    HStack(alignment: .top) {
                        coluna(e.tr("Saldo"), e.dinheiro(e.resumo?.saldo ?? 0))
                        coluna(e.tr("A receber"), e.dinheiro(e.resumo?.receber ?? 0))
                        coluna(e.tr("Vendas"), "\(e.vendas)")
                    }
                    .padding(.bottom, 8)
                    Rectangle().fill(Color.white.opacity(0.12)).frame(height: 0.5)
                    if e.ultimas.isEmpty { Vazio(e: e).frame(height: 60) }
                    ForEach(Array(e.ultimas.prefix(3).enumerated()), id: \.offset) { _, v in
                        Linha(venda: v, e: e).frame(height: 32)
                    }
                }
            }
        }
        .configurationDisplayName("Painel completo")
        .description("Hoje, semana, saldo e últimas vendas juntos.")
        .supportedFamilies([.systemLarge])
    }

    func coluna(_ t: String, _ v: String) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            Text(t).font(.system(size: 12)).foregroundStyle(cinza)
            Text(v).font(.system(size: 15)).monospacedDigit().lineLimit(1).minimumScaleFactor(0.6)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

// MARK: - Ilha Dinâmica

// Aparência de cada acontecimento.
struct Jeito {
    var simbolo: String
    var cor: Color
    var fim: String

    init(_ tipo: String, _ tom: [Color]) {
        switch tipo {
        case "venda": simbolo = "checkmark"; cor = tom[1]; fim = "Pago"
        case "pixg": simbolo = "clock.fill"; cor = tom[1]; fim = "Aguardando"
        case "saque": simbolo = "arrow.up.right"; cor = tom[1]; fim = "Enviado"
        case "meta": simbolo = "target"; cor = tom[1]; fim = "Quase lá"
        case "rec": simbolo = "xmark"; cor = Color(white: 0.42); fim = "Recusado"
        case "est": simbolo = "arrow.uturn.backward"; cor = Color(white: 0.42); fim = "Estornado"
        default: simbolo = "chart.bar.fill"; cor = tom[2]; fim = ""
        }
    }
}

// Bolinha branca com a inicial de quem comprou; nos outros avisos, o símbolo.
struct Selo: View {
    var estado: SphexAtividade.ContentState
    var tom: [Color]
    var lado: CGFloat
    var body: some View {
        Group {
            if estado.tipo == "venda", let i = estado.pessoa.first {
                Text(String(i)).font(.system(size: lado * 0.46, weight: .semibold))
            } else if estado.tipo == "dia" {
                Marca(altura: lado * 0.55)
            } else {
                Image(systemName: Jeito(estado.tipo, tom).simbolo).font(.system(size: lado * 0.38, weight: .semibold))
            }
        }
        .foregroundStyle(Color.black)
        .frame(width: lado, height: lado)
        .background(Circle().fill(Color.white))
    }
}

// Trilha na cor do tema: começa curta, corre até o fim e o "Pago" acende.
struct Trilha: View {
    var estado: SphexAtividade.ContentState
    var tom: [Color]

    var cheia: Bool { return estado.etapa > 0 }
    var parte: CGFloat {
        if estado.tipo == "pixg" { return 0.6 }
        return cheia ? 1 : 0.34
    }

    var body: some View {
        let j = Jeito(estado.tipo, tom)
        GeometryReader { g in
            ZStack(alignment: .leading) {
                Capsule().fill(Color(white: 0.13))
                ZStack {
                    Capsule().fill(LinearGradient(colors: [j.cor.opacity(0.7), j.cor], startPoint: .leading, endPoint: .trailing))
                    Listras().stroke(Color.black.opacity(0.18), lineWidth: 3).clipShape(Capsule())
                }
                .frame(width: max(g.size.height, g.size.width * parte))
                Text(estado.metodo.isEmpty ? estado.titulo : estado.metodo)
                    .font(.system(size: 12, weight: .semibold)).lineLimit(1).padding(.leading, 12)
                HStack(spacing: 4) {
                    if cheia { Image(systemName: j.simbolo).font(.system(size: 9, weight: .bold)) }
                    Text(traduz(cheia ? j.fim : "Pagando", estado.idioma)).font(.system(size: 12, weight: .semibold))
                }
                .foregroundStyle(cheia ? Color.black : Color(white: 0.7))
                .padding(.horizontal, 11).frame(height: 20)
                .background(Capsule().fill(cheia ? Color.white : Color(white: 0.24)))
                .padding(.trailing, 3)
                .frame(maxWidth: .infinity, alignment: .trailing)
            }
            .foregroundStyle(Color.white)
        }
        .frame(height: 26)
        .animation(.easeInOut(duration: 1.3), value: estado.etapa)
    }
}

struct Listras: Shape {
    func path(in r: CGRect) -> Path {
        var p = Path()
        var x: CGFloat = -r.height
        while x < r.width {
            p.move(to: CGPoint(x: x, y: r.height))
            p.addLine(to: CGPoint(x: x + r.height * 0.6, y: 0))
            x += 8
        }
        return p
    }
}

struct Quem: View {
    var estado: SphexAtividade.ContentState
    var body: some View {
        VStack(alignment: .leading, spacing: 1) {
            Text(estado.titulo).font(.system(size: 12)).foregroundStyle(cinza).lineLimit(1).minimumScaleFactor(0.8)
            Text(estado.tipo == "dia" ? "SphexPay" : estado.pessoa).font(.system(size: 16, weight: .medium)).lineLimit(1).minimumScaleFactor(0.8)
        }
    }
}

struct Quanto: View {
    var estado: SphexAtividade.ContentState
    var body: some View {
        VStack(alignment: .trailing, spacing: 1) {
            if !estado.hora.isEmpty { Text(estado.hora).font(.system(size: 12)).foregroundStyle(cinza) }
            Text(estado.valor).font(.system(size: 20, weight: .regular)).monospacedDigit().minimumScaleFactor(0.55).lineLimit(1)
        }
    }
}

struct SphexIlha: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: SphexAtividade.self) { ctx in
            let tom = cores(ctx.attributes.tema ?? (ctx.attributes.vermelho ? "verm" : "azul"))
            VStack(spacing: 13) {
                HStack(spacing: 12) {
                    Selo(estado: ctx.state, tom: tom, lado: 28)
                    Quem(estado: ctx.state)
                    Spacer(minLength: 6)
                    Quanto(estado: ctx.state)
                }
                if ctx.state.tipo != "dia" { Trilha(estado: ctx.state, tom: tom) }
            }
            .foregroundStyle(Color.white)
            .padding(16)
            .activityBackgroundTint(Color.black)
            .activitySystemActionForegroundColor(Color.white)
        } dynamicIsland: { ctx in
            let tom = cores(ctx.attributes.tema ?? (ctx.attributes.vermelho ? "verm" : "azul"))
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    HStack(spacing: 10) {
                        Selo(estado: ctx.state, tom: tom, lado: 26)
                        Quem(estado: ctx.state)
                    }
                    .padding(.leading, 4)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Quanto(estado: ctx.state).frame(maxHeight: .infinity).padding(.trailing, 4)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    if ctx.state.tipo != "dia" {
                        Trilha(estado: ctx.state, tom: tom).padding(.horizontal, 4).padding(.top, 8)
                    }
                }
            } compactLeading: {
                Marca(altura: 18).foregroundStyle(Color.white).padding(.leading, 2)
            } compactTrailing: {
                if ctx.state.curto.isEmpty {
                    Image(systemName: "chart.bar.fill").font(.system(size: 12)).foregroundStyle(tom[2])
                } else {
                    Text(ctx.state.curto).font(.system(size: 13, weight: .semibold)).monospacedDigit().foregroundStyle(tom[2])
                }
            } minimal: {
                Marca(altura: 16).foregroundStyle(Color.white)
            }
            .keylineTint(tom[2])
        }
    }
}

@main
struct SphexWidgets: WidgetBundle {
    var body: some Widget {
        SphexVendas()
        SphexSemana()
        SphexPlaca()
        SphexCarteira()
        SphexUltimas()
        SphexPainel()
        SphexIlha()
    }
}
