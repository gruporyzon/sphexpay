import ActivityKit
import Foundation

// Dados da Ilha Dinâmica. Vale para o app e para a extensão (o script cola nos dois).
struct SphexAtividade: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        // dia (parada), venda, pixg, saque, meta, rec ou est
        var tipo: String
        var titulo: String
        var valor: String
        var curto: String
        var pessoa: String
        var metodo: String
        var hora: String
    }
    var vermelho: Bool
    var inicio: Date
}
