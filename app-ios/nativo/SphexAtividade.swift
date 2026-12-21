import ActivityKit
import Foundation

// Dados da Ilha Dinâmica. Vale para o app e para a extensão (o script cola nos dois).
struct SphexAtividade: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        var titulo: String
        var valor: String
        var curto: String
        var vendas: Int
    }
    var vermelho: Bool
    var demo: Bool
    var inicio: Date
}
