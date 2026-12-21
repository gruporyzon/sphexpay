// Widgets da tela de início e da tela bloqueada, e a Ilha Dinâmica do SphexPay.
import ActivityKit
import SwiftUI
import WidgetKit

func cores(_ vermelho: Bool) -> [Color] {
    return vermelho
        ? [Color(red: 0.24, green: 0.03, blue: 0.04), Color(red: 0.90, green: 0.21, blue: 0.23), Color(red: 1.0, green: 0.48, blue: 0.36)]
        : [Color(red: 0.03, green: 0.07, blue: 0.72), Color(red: 0.17, green: 0.42, blue: 1.0), Color(red: 0.10, green: 0.71, blue: 1.0)]
}

func reais(_ centavos: Double) -> String {
    let f = NumberFormatter()
    f.numberStyle = .currency
    f.locale = Locale(identifier: "pt_BR")
    f.currencyCode = "BRL"
    return f.string(from: NSNumber(value: centavos / 100)) ?? "R$ 0,00"
}

struct Entrada: TimelineEntry {
    let date: Date
    let resumo: SphexResumo?

    // passou da meia-noite: o vendido de ontem não aparece como se fosse de hoje
    var deHoje: Bool {
        guard let r = resumo else { return false }
        return Calendar.current.isDate(Date(timeIntervalSince1970: r.dia / 1000), inSameDayAs: date)
    }
    var valor: String {
        guard let r = resumo else { return "Abra o app" }
        if r.oculto { return "R$ ••••" }
        return deHoje ? reais(r.vendido) : reais(0)
    }
    var vendas: Int { return deHoje ? (resumo?.vendas ?? 0) : 0 }
    var parte: Double {
        guard let r = resumo, r.meta > 0 else { return resumo == nil ? 0 : 1 }
        return min(1, max(0, r.total / r.meta))
    }
    var vermelho: Bool { return resumo?.tema == "verm" }
}

struct Fonte: TimelineProvider {
    static let exemplo = SphexResumo(vendido: 0, vendas: 0, total: 0, meta: 1_000_000, placa: "Sphex 10K", tema: "azul", oculto: false, dia: Date().timeIntervalSince1970 * 1000)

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

struct Marca: View {
    var altura: CGFloat
    var body: some View {
        Image("Marca").resizable().renderingMode(.template).scaledToFit().frame(height: altura)
    }
}

struct Fundo: View {
    var vermelho: Bool
    var body: some View {
        let c = cores(vermelho)
        ZStack {
            LinearGradient(colors: [c[0], c[1]], startPoint: .bottomLeading, endPoint: .topTrailing)
            RadialGradient(colors: [c[2].opacity(0.95), c[2].opacity(0)], center: UnitPoint(x: 0.92, y: 0.2), startRadius: 0, endRadius: 150)
        }
    }
}

struct WidgetVista: View {
    @Environment(\.widgetFamily) var familia
    var e: Entrada

    var barra: some View {
        GeometryReader { g in
            ZStack(alignment: .leading) {
                Capsule().fill(Color.white.opacity(0.22))
                Capsule().fill(Color.white).frame(width: max(6, g.size.width * e.parte))
            }
        }
        .frame(height: 6)
    }

    var casa: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack {
                Text("Vendido hoje").font(.system(size: 13, weight: .medium)).foregroundStyle(Color.white.opacity(0.75))
                Spacer()
                Marca(altura: 20)
            }
            Spacer(minLength: 6)
            Text(e.valor).font(.system(size: familia == .systemSmall ? 24 : 34, weight: .semibold)).minimumScaleFactor(0.5).lineLimit(1)
            Text(e.vendas == 1 ? "1 venda" : "\(e.vendas) vendas").font(.system(size: 13)).foregroundStyle(Color.white.opacity(0.75)).padding(.top, 1)
            Spacer(minLength: 6)
            barra
            HStack {
                Text(e.resumo?.placa ?? "SphexPay").font(.system(size: 11, weight: .medium))
                Spacer()
                Text("\(Int(e.parte * 100))%").font(.system(size: 11, weight: .medium))
            }
            .foregroundStyle(Color.white.opacity(0.8)).padding(.top, 5)
        }
        .foregroundStyle(Color.white)
    }

    @ViewBuilder var conteudo: some View {
        switch familia {
        case .accessoryCircular:
            Gauge(value: e.parte) { Marca(altura: 16) } currentValueLabel: { Text("\(Int(e.parte * 100))%") }
                .gaugeStyle(.accessoryCircularCapacity)
        case .accessoryInline:
            Text("Hoje \(e.valor)")
        case .accessoryRectangular:
            VStack(alignment: .leading, spacing: 1) {
                Text("SphexPay hoje").font(.system(size: 12, weight: .medium)).opacity(0.7)
                Text(e.valor).font(.system(size: 19, weight: .semibold)).minimumScaleFactor(0.6).lineLimit(1)
                Text(e.vendas == 1 ? "1 venda" : "\(e.vendas) vendas").font(.system(size: 12))
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        default:
            casa
        }
    }

    var body: some View {
        if #available(iOS 17.0, *) {
            conteudo.containerBackground(for: .widget) { Fundo(vermelho: e.vermelho) }
        } else if familia == .systemSmall || familia == .systemMedium {
            conteudo.padding(16).background(Fundo(vermelho: e.vermelho))
        } else {
            conteudo
        }
    }
}

struct SphexVendas: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "SphexVendas", provider: Fonte()) { e in WidgetVista(e: e) }
            .configurationDisplayName("Vendas de hoje")
            .description("Quanto você vendeu hoje e quanto falta para a próxima placa.")
            .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular, .accessoryInline])
    }
}

// Ilha Dinâmica do modo apresentação. O selo "Demonstração" fica sempre visível.
struct SphexIlha: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: SphexAtividade.self) { ctx in
            HStack(spacing: 14) {
                Marca(altura: 26).foregroundStyle(Color.white)
                    .frame(width: 48, height: 48)
                    .background(Circle().fill(LinearGradient(colors: [cores(ctx.attributes.vermelho)[2], cores(ctx.attributes.vermelho)[1]], startPoint: .topLeading, endPoint: .bottomTrailing)))
                VStack(alignment: .leading, spacing: 2) {
                    Text(ctx.state.titulo).font(.system(size: 15, weight: .medium))
                    Text("Demonstração").font(.system(size: 12, weight: .semibold)).foregroundStyle(Color.orange)
                }
                Spacer()
                VStack(alignment: .trailing, spacing: 2) {
                    Text(ctx.state.valor).font(.system(size: 19, weight: .semibold))
                    Text(ctx.state.vendas == 1 ? "1 venda" : "\(ctx.state.vendas) vendas").font(.system(size: 12)).foregroundStyle(Color.white.opacity(0.6))
                }
            }
            .foregroundStyle(Color.white)
            .padding(16)
            .activityBackgroundTint(Color.black.opacity(0.85))
        } dynamicIsland: { ctx in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Marca(altura: 26).foregroundStyle(Color.white).padding(.leading, 6)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Text(ctx.state.valor).font(.system(size: 18, weight: .semibold)).padding(.trailing, 6)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    HStack {
                        Text(ctx.state.titulo).font(.system(size: 14, weight: .medium))
                        Spacer()
                        Text("Demonstração").font(.system(size: 12, weight: .semibold)).foregroundStyle(Color.orange)
                    }
                    .padding(.horizontal, 6)
                }
            } compactLeading: {
                Marca(altura: 18).foregroundStyle(Color.white)
            } compactTrailing: {
                Text("Demo").font(.system(size: 13, weight: .semibold)).foregroundStyle(cores(ctx.attributes.vermelho)[2])
            } minimal: {
                Marca(altura: 16).foregroundStyle(cores(ctx.attributes.vermelho)[2])
            }
            .keylineTint(cores(ctx.attributes.vermelho)[2])
        }
    }
}

@main
struct SphexWidgets: WidgetBundle {
    var body: some Widget {
        SphexVendas()
        SphexIlha()
    }
}
