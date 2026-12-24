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
        // 0 = pagamento entrando (barra curta), 1 = concluído (barra cheia)
        var etapa: Int
        // pt-BR, en-US ou es-ES; opcional para ler uma ilha criada por versão anterior
        var idioma: String?
    }
    var vermelho: Bool
    // azul, verm, violeta, ouro ou titanio; opcional para ler uma ilha criada por versão anterior
    var tema: String?
    var inicio: Date
}
