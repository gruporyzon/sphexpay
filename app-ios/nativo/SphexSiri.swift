import AppIntents
import Foundation

// Perguntas à Siri. Respondem com o resumo que o app guardou no Chaves deste iPhone (o mesmo dos widgets):
// só totais, nunca nome de cliente. Pedem o iPhone desbloqueado e respeitam o "ocultar valores".
@available(iOS 16.4, *)
enum SphexFala {
    static func dinheiro(_ v: Double, _ r: SphexResumo) -> String {
        let f = NumberFormatter()
        f.numberStyle = .currency
        f.currencyCode = r.moeda ?? "BRL"
        f.locale = Locale(identifier: "pt_BR")
        return f.string(from: NSNumber(value: v)) ?? String(format: "%.2f", v)
    }

    static func vendas(_ n: Int) -> String {
        return n == 1 ? "1 venda" : "\(n) vendas"
    }

    // O dia do resumo é a meia-noite de quando o app gravou.
    static func ehHoje(_ r: SphexResumo) -> Bool {
        return Calendar.current.isDateInToday(Date(timeIntervalSince1970: r.dia / 1000))
    }

    static func quando(_ r: SphexResumo) -> String {
        guard let em = r.em else { return "" }
        let f = DateFormatter()
        f.locale = Locale(identifier: "pt_BR")
        f.dateFormat = "HH:mm"
        return "Até as " + f.string(from: Date(timeIntervalSince1970: em / 1000)) + ", "
    }

    // Texto que impede a resposta, ou nil quando dá para responder.
    static func impede(_ r: SphexResumo?) -> String? {
        guard let r = r else { return "Abra o SphexPay e entre na sua conta para eu ver as suas vendas." }
        if r.oculto { return "Os valores estão ocultos no SphexPay. Toque no olho, dentro do app, para mostrar." }
        return nil
    }

    static func marca(_ r: SphexResumo) -> String {
        return (r.marca ?? "").isEmpty ? "" : " São números da Apresentação."
    }

    static func hoje() -> String {
        let r = SphexResumo.le()
        if let t = impede(r) { return t }
        guard let r = r else { return "" }
        if !ehHoje(r) { return "O SphexPay ainda não foi aberto hoje. Abra o app para eu ver as vendas do dia." }
        if r.vendas == 0 { return quando(r) + "nenhuma venda aprovada hoje. A próxima pode ser agora." + marca(r) }
        return quando(r) + "você vendeu " + dinheiro(r.vendido, r) + " hoje, em " + vendas(r.vendas) + "." + marca(r)
    }

    static func semana() -> String {
        let r = SphexResumo.le()
        if let t = impede(r) { return t }
        guard let r = r else { return "" }
        let s = r.semana ?? []
        if !ehHoje(r) || s.isEmpty { return "Abra o SphexPay para eu atualizar a sua semana." }
        return quando(r) + "você vendeu " + dinheiro(s.reduce(0, +), r) + " nos últimos 7 dias." + marca(r)
    }

    static func saldo() -> String {
        let r = SphexResumo.le()
        if let t = impede(r) { return t }
        guard let r = r else { return "" }
        guard ehHoje(r), let saldo = r.saldo else { return "Abra o SphexPay para eu atualizar o seu saldo." }
        var t = quando(r) + "você tem " + dinheiro(saldo, r) + " disponíveis"
        if let receber = r.receber, receber > 0 { t += " e " + dinheiro(receber, r) + " a receber" }
        return t + "." + marca(r)
    }
}

@available(iOS 16.4, *)
struct SphexVendasHoje: AppIntent {
    static var title: LocalizedStringResource = "Quanto vendi hoje"
    static var description = IntentDescription("Diz o total e o número de vendas aprovadas hoje.")
    static var openAppWhenRun: Bool = false
    static var authenticationPolicy: IntentAuthenticationPolicy = .requiresAuthentication

    func perform() async throws -> some IntentResult & ProvidesDialog {
        return .result(dialog: IntentDialog(stringLiteral: SphexFala.hoje()))
    }
}

@available(iOS 16.4, *)
struct SphexVendasSemana: AppIntent {
    static var title: LocalizedStringResource = "Como foi minha semana"
    static var description = IntentDescription("Diz quanto você vendeu nos últimos 7 dias.")
    static var openAppWhenRun: Bool = false
    static var authenticationPolicy: IntentAuthenticationPolicy = .requiresAuthentication

    func perform() async throws -> some IntentResult & ProvidesDialog {
        return .result(dialog: IntentDialog(stringLiteral: SphexFala.semana()))
    }
}

@available(iOS 16.4, *)
struct SphexSaldo: AppIntent {
    static var title: LocalizedStringResource = "Qual é meu saldo"
    static var description = IntentDescription("Diz o saldo disponível e o que falta receber.")
    static var openAppWhenRun: Bool = false
    static var authenticationPolicy: IntentAuthenticationPolicy = .requiresAuthentication

    func perform() async throws -> some IntentResult & ProvidesDialog {
        return .result(dialog: IntentDialog(stringLiteral: SphexFala.saldo()))
    }
}

@available(iOS 16.4, *)
struct SphexAtalhos: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: SphexVendasHoje(),
            phrases: [
                "Quanto vendi hoje no \(.applicationName)",
                "Quanto eu vendi hoje no \(.applicationName)",
                "Quanto vendi no \(.applicationName)",
                "Minhas vendas de hoje no \(.applicationName)",
                "Vendas do \(.applicationName)"
            ],
            shortTitle: "Vendas de hoje",
            systemImageName: "chart.bar.fill"
        )
        AppShortcut(
            intent: SphexVendasSemana(),
            phrases: [
                "Como foi minha semana no \(.applicationName)",
                "Quanto vendi na semana no \(.applicationName)",
                "Minha semana no \(.applicationName)"
            ],
            shortTitle: "Minha semana",
            systemImageName: "calendar"
        )
        AppShortcut(
            intent: SphexSaldo(),
            phrases: [
                "Qual é meu saldo no \(.applicationName)",
                "Quanto tenho no \(.applicationName)",
                "Meu saldo no \(.applicationName)"
            ],
            shortTitle: "Meu saldo",
            systemImageName: "wallet.pass.fill"
        )
    }
}
