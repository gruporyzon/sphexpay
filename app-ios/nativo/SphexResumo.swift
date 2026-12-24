import Foundation
import Security

// Resumo do dia dividido entre o app e o widget pelo Chaves do iPhone.
// Só números agregados: nenhum nome, e-mail ou dado de cliente.
struct SphexResumo: Codable {
    var vendido: Double
    var vendas: Int
    var total: Double
    var meta: Double
    var placa: String
    var tema: String
    var oculto: Bool
    var dia: Double
    var moeda: String?
    // a partir da 1.0.3; opcionais para ler o resumo gravado por uma versão anterior
    var ontem: Double?
    var base: Double?
    var semana: [Double]?
    var horas: [Double]?
    var saldo: Double?
    var receber: Double?
    var ultimas: [Venda]?
    // a partir da 1.0.5
    var idioma: String?
    // "Apresentação" enquanto os números são simulados; vazio nos números reais
    var marca: String?
    // a partir da 1.0.13: quando o app gravou, em milissegundos
    var em: Double?

    // só forma de pagamento, valor e hora
    struct Venda: Codable, Hashable {
        var m: String
        var c: Double
        var t: Double
    }

    static func consulta() -> [String: Any] {
        return [kSecClass as String: kSecClassGenericPassword,
                kSecAttrService as String: "br.com.sphexpay.resumo",
                kSecAttrAccount as String: "widget",
                kSecAttrAccessGroup as String: (Bundle.main.object(forInfoDictionaryKey: "SphexGrupo") as? String) ?? ""]
    }

    static func grava(_ json: String) {
        let q = consulta()
        SecItemDelete(q as CFDictionary)
        guard let d = json.data(using: .utf8), (try? JSONDecoder().decode(SphexResumo.self, from: d)) != nil else { return }
        var n = q
        n[kSecValueData as String] = d
        n[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        SecItemAdd(n as CFDictionary, nil)
    }

    static func le() -> SphexResumo? {
        var q = consulta()
        q[kSecReturnData as String] = true
        q[kSecMatchLimit as String] = kSecMatchLimitOne
        var item: CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary, &item) == errSecSuccess, let d = item as? Data else { return nil }
        return try? JSONDecoder().decode(SphexResumo.self, from: d)
    }
}
