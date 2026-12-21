// Parte do iPhone usada pelo app (chamada por web/nativo.js).
// O script scripts/prepara_ios.py cola este arquivo no fim do AppDelegate.swift.
import ActivityKit
import Capacitor
import Foundation
import LocalAuthentication
import PhotosUI
import SafariServices
import Security
import UIKit
import UserNotifications
import WidgetKit

// Chaves (Keychain): a sessão fica só no app; o resumo do widget fica no grupo dividido com a extensão.
enum SphexCofre {
    static let servico = "br.com.sphexpay.sessao"

    static func consulta(_ chave: String) -> [String: Any] {
        return [kSecClass as String: kSecClassGenericPassword,
                kSecAttrService as String: servico,
                kSecAttrAccount as String: chave]
    }

    static func le(_ chave: String) -> String? {
        var q = consulta(chave)
        q[kSecReturnData as String] = true
        q[kSecMatchLimit as String] = kSecMatchLimitOne
        var item: CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary, &item) == errSecSuccess, let d = item as? Data else { return nil }
        return String(data: d, encoding: .utf8)
    }

    static func grava(_ chave: String, _ valor: String) -> Bool {
        let d = Data(valor.utf8)
        let status = SecItemUpdate(consulta(chave) as CFDictionary, [kSecValueData as String: d] as CFDictionary)
        if status == errSecSuccess { return true }
        var q = consulta(chave)
        q[kSecValueData as String] = d
        q[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        return SecItemAdd(q as CFDictionary, nil) == errSecSuccess
    }

    static func apaga(_ chave: String) {
        SecItemDelete(consulta(chave) as CFDictionary)
    }

    static func apagaTudo() {
        SecItemDelete([kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: servico] as CFDictionary)
    }
}

final class SphexAvisos: NSObject, UNUserNotificationCenterDelegate {
    static let shared = SphexAvisos()
    var aoTocar: (() -> Void)?

    // com o app aberto quem mostra o aviso é a própria tela do app
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification,
                                withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        completionHandler([])
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse,
                                withCompletionHandler completionHandler: @escaping () -> Void) {
        DispatchQueue.main.async { self.aoTocar?() }
        completionHandler()
    }
}

@objc(SphexNativePlugin)
public class SphexNativePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SphexNativePlugin"
    public let jsName = "SphexNative"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "vibra", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cofreLe", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cofreGrava", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cofreApaga", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "faceId", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "icone", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "barra", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "abre", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "compartilha", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "widget", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ilhaInicia", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ilhaEncerra", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "avisosEstado", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "avisosPede", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "agenda", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "agendaLimpa", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ajustes", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "fotos", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "arquivoLe", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "arquivoGrava", returnType: CAPPluginReturnPromise)
    ]

    private var pedidoFotos: CAPPluginCall?

    override public func load() {
        // o Keychain sobrevive à desinstalação: numa instalação nova, a sessão antiga não volta
        if !UserDefaults.standard.bool(forKey: "sphex.instalado") {
            SphexCofre.apagaTudo()
            UserDefaults.standard.set(true, forKey: "sphex.instalado")
        }
        NotificationCenter.default.addObserver(self, selector: #selector(recebeuAparelho(_:)),
                                               name: .capacitorDidRegisterForRemoteNotifications, object: nil)
        SphexAvisos.shared.aoTocar = { [weak self] in
            self?.notifyListeners("toqueAviso", data: [:], retainUntilConsumed: true)
        }
        DispatchQueue.main.async { [weak self] in
            UNUserNotificationCenter.current().delegate = SphexAvisos.shared
            guard let web = self?.bridge?.webView else { return }
            web.scrollView.bounces = false
            web.scrollView.contentInsetAdjustmentBehavior = .never
            web.scrollView.pinchGestureRecognizer?.isEnabled = false
            web.allowsBackForwardNavigationGestures = false
            web.isOpaque = false
            web.backgroundColor = .black
        }
    }

    @objc func recebeuAparelho(_ n: Notification) {
        guard let d = n.object as? Data else { return }
        let token = d.map { String(format: "%02x", $0) }.joined()
        notifyListeners("aparelho", data: ["token": token, "ambiente": "production"], retainUntilConsumed: true)
    }

    @objc func vibra(_ call: CAPPluginCall) {
        let tipo = call.getString("tipo") ?? "medio"
        DispatchQueue.main.async {
            switch tipo {
            case "leve": UIImpactFeedbackGenerator(style: .light).impactOccurred(intensity: 0.6)
            case "forte": UIImpactFeedbackGenerator(style: .heavy).impactOccurred()
            default: UIImpactFeedbackGenerator(style: .medium).impactOccurred(intensity: 0.75)
            }
            call.resolve()
        }
    }

    @objc func cofreLe(_ call: CAPPluginCall) {
        guard let k = call.getString("chave") else { call.reject("chave"); return }
        if let v = SphexCofre.le(k) { call.resolve(["valor": v]) } else { call.resolve([:]) }
    }

    @objc func cofreGrava(_ call: CAPPluginCall) {
        guard let k = call.getString("chave"), let v = call.getString("valor") else { call.reject("chave"); return }
        if SphexCofre.grava(k, v) { call.resolve() } else { call.reject("não gravou") }
    }

    @objc func cofreApaga(_ call: CAPPluginCall) {
        guard let k = call.getString("chave") else { call.reject("chave"); return }
        SphexCofre.apaga(k)
        call.resolve()
    }

    // Face ID, com o código do iPhone como reserva
    @objc func faceId(_ call: CAPPluginCall) {
        let ctx = LAContext()
        let motivo = call.getString("motivo") ?? "Abrir o SphexPay"
        var erro: NSError?
        guard ctx.canEvaluatePolicy(.deviceOwnerAuthentication, error: &erro) else { call.resolve(["ok": false]); return }
        ctx.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: motivo) { ok, _ in
            call.resolve(["ok": ok])
        }
    }

    @objc func icone(_ call: CAPPluginCall) {
        let nome = call.getString("nome") ?? ""
        DispatchQueue.main.async {
            guard UIApplication.shared.supportsAlternateIcons else { call.resolve(["ok": false]); return }
            UIApplication.shared.setAlternateIconName(nome.isEmpty ? nil : nome) { erro in
                call.resolve(["ok": erro == nil])
            }
        }
    }

    @objc func barra(_ call: CAPPluginCall) {
        let claro = call.getBool("claro") ?? true
        DispatchQueue.main.async {
            self.bridge?.statusBarStyle = claro ? .lightContent : .darkContent
            call.resolve()
        }
    }

    @objc func abre(_ call: CAPPluginCall) {
        guard let s = call.getString("url"), let url = URL(string: s), url.scheme == "https" else { call.reject("url"); return }
        DispatchQueue.main.async {
            let tela = SFSafariViewController(url: url)
            tela.preferredBarTintColor = .black
            tela.preferredControlTintColor = .white
            self.bridge?.viewController?.present(tela, animated: true)
            call.resolve()
        }
    }

    @objc func compartilha(_ call: CAPPluginCall) {
        let texto = call.getString("texto") ?? ""
        DispatchQueue.main.async {
            let item: Any = URL(string: texto) ?? texto
            let folha = UIActivityViewController(activityItems: [item], applicationActivities: nil)
            self.bridge?.viewController?.present(folha, animated: true)
            call.resolve()
        }
    }

    @objc func widget(_ call: CAPPluginCall) {
        SphexResumo.grava(call.getString("dados") ?? "")
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve()
    }

    @objc func ilhaInicia(_ call: CAPPluginCall) {
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { call.resolve(["ok": false]); return }
        let estado = SphexAtividade.ContentState(titulo: call.getString("titulo") ?? "SphexPay",
                                                 valor: call.getString("valor") ?? "",
                                                 vendas: call.getInt("vendas") ?? 0)
        let dados = SphexAtividade(vermelho: call.getString("tema") == "verm", inicio: Date())
        Task {
            for a in Activity<SphexAtividade>.activities { await a.end(nil, dismissalPolicy: .immediate) }
            do {
                _ = try Activity.request(attributes: dados, content: ActivityContent(state: estado, staleDate: Date().addingTimeInterval(3600)), pushType: nil)
                call.resolve(["ok": true])
            } catch {
                call.resolve(["ok": false])
            }
        }
    }

    @objc func ilhaEncerra(_ call: CAPPluginCall) {
        Task {
            for a in Activity<SphexAtividade>.activities { await a.end(nil, dismissalPolicy: .immediate) }
            call.resolve()
        }
    }

    private func registra() {
        DispatchQueue.main.async { UIApplication.shared.registerForRemoteNotifications() }
    }

    @objc func avisosEstado(_ call: CAPPluginCall) {
        UNUserNotificationCenter.current().getNotificationSettings { s in
            switch s.authorizationStatus {
            case .notDetermined: call.resolve(["estado": "pedir"])
            case .denied: call.resolve(["estado": "negado"])
            default:
                self.registra()
                call.resolve(["estado": "ligado"])
            }
        }
    }

    @objc func avisosPede(_ call: CAPPluginCall) {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { ok, _ in
            if ok { self.registra() }
            call.resolve(["estado": ok ? "ligado" : "negado"])
        }
    }

    // avisos do modo apresentação com o app fora da tela (sempre com "Demonstração" no título)
    @objc func agenda(_ call: CAPPluginCall) {
        let itens = call.getArray("itens") ?? []
        let central = UNUserNotificationCenter.current()
        for (i, item) in itens.prefix(60).enumerated() {
            guard let d = item as? [String: Any], let em = (d["em"] as? NSNumber)?.doubleValue else { continue }
            let c = UNMutableNotificationContent()
            c.title = d["titulo"] as? String ?? "Demonstração"
            c.body = d["texto"] as? String ?? ""
            c.sound = .default
            c.threadIdentifier = "apresentacao"
            let gatilho = UNTimeIntervalNotificationTrigger(timeInterval: max(1, em), repeats: false)
            central.add(UNNotificationRequest(identifier: "apresentacao-\(i)", content: c, trigger: gatilho))
        }
        call.resolve()
    }

    @objc func agendaLimpa(_ call: CAPPluginCall) {
        let ids = (0..<60).map { "apresentacao-\($0)" }
        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: ids)
        UNUserNotificationCenter.current().removeDeliveredNotifications(withIdentifiers: ids)
        call.resolve()
    }

    @objc func ajustes(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let u = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(u) }
            call.resolve()
        }
    }
}

// Galeria do iPhone (o app só recebe as fotos escolhidas) e arquivos guardados no aparelho.
extension SphexNativePlugin: PHPickerViewControllerDelegate {
    @objc func fotos(_ call: CAPPluginCall) {
        let maximo = max(1, min(10, call.getInt("max") ?? 1))
        DispatchQueue.main.async {
            guard let tela = self.bridge?.viewController, self.pedidoFotos == nil else { call.resolve(["fotos": []]); return }
            self.pedidoFotos = call
            var c = PHPickerConfiguration()
            c.filter = .images
            c.selectionLimit = maximo
            c.selection = .ordered
            let galeria = PHPickerViewController(configuration: c)
            galeria.delegate = self
            galeria.isModalInPresentation = true
            tela.present(galeria, animated: true)
        }
    }

    public func picker(_ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
        picker.dismiss(animated: true)
        let call = pedidoFotos
        pedidoFotos = nil
        let grupo = DispatchGroup()
        var prontas: [Int: String] = [:]
        for (i, r) in results.enumerated() where r.itemProvider.canLoadObject(ofClass: UIImage.self) {
            grupo.enter()
            r.itemProvider.loadObject(ofClass: UIImage.self) { objeto, _ in
                let texto = (objeto as? UIImage).flatMap { SphexNativePlugin.reduz($0) }
                DispatchQueue.main.async {
                    if let t = texto { prontas[i] = t }
                    grupo.leave()
                }
            }
        }
        grupo.notify(queue: .main) {
            call?.resolve(["fotos": prontas.keys.sorted().compactMap { prontas[$0] }])
        }
    }

    static func reduz(_ imagem: UIImage) -> String? {
        let escala = min(1, 1400 / max(imagem.size.width, imagem.size.height, 1))
        let lado = CGSize(width: imagem.size.width * escala, height: imagem.size.height * escala)
        let formato = UIGraphicsImageRendererFormat()
        formato.scale = 1
        let menor = UIGraphicsImageRenderer(size: lado, format: formato).image { _ in imagem.draw(in: CGRect(origin: .zero, size: lado)) }
        guard let d = menor.jpegData(compressionQuality: 0.9) else { return nil }
        return "data:image/jpeg;base64," + d.base64EncodedString()
    }

    private func caminho(_ call: CAPPluginCall) -> URL? {
        guard let nome = call.getString("nome"), nome.range(of: "^[a-z0-9-]{1,80}$", options: .regularExpression) != nil,
              let pasta = try? FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true) else { return nil }
        return pasta.appendingPathComponent(nome + ".json")
    }

    @objc func arquivoLe(_ call: CAPPluginCall) {
        guard let u = caminho(call) else { call.reject("nome"); return }
        call.resolve(["texto": (try? String(contentsOf: u, encoding: .utf8)) ?? ""])
    }

    @objc func arquivoGrava(_ call: CAPPluginCall) {
        guard let u = caminho(call), let texto = call.getString("texto") else { call.reject("nome"); return }
        do {
            try Data(texto.utf8).write(to: u, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
            call.resolve()
        } catch {
            call.reject("não gravou")
        }
    }
}

// Tela principal: registra o plugin antes de a página abrir.
class SphexViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(SphexNativePlugin())
    }
}
