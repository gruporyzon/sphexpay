// Parte do iPhone usada pelo app (chamada por web/nativo.js).
// O script scripts/prepara_ios.py cola este arquivo no fim do AppDelegate.swift.
import ActivityKit
import Capacitor
import CoreMotion
import Foundation
import LocalAuthentication
import PassKit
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

    // Devolve o código do sistema quando não grava (0 = gravou), para o app saber o motivo.
    static func grava(_ chave: String, _ valor: String) -> OSStatus {
        let d = Data(valor.utf8)
        if SecItemUpdate(consulta(chave) as CFDictionary, [kSecValueData as String: d] as CFDictionary) == errSecSuccess { return errSecSuccess }
        SecItemDelete(consulta(chave) as CFDictionary)
        var q = consulta(chave)
        q[kSecValueData as String] = d
        q[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        return SecItemAdd(q as CFDictionary, nil)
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
    var aoTocar: ((String) -> Void)?

    // O servidor entrega vendas reais e resumo; o JavaScript não duplica o aviso quando APNs está disponível.
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification,
                                withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        completionHandler([.banner, .list, .sound])
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse,
                                withCompletionHandler completionHandler: @escaping () -> Void) {
        let abre = response.notification.request.content.userInfo["abre"] as? String ?? ""
        DispatchQueue.main.async { self.aoTocar?(abre) }
        completionHandler()
    }
}

// Toques próprios (sons/*.caf). Nome vazio ou desconhecido toca o som padrão do iPhone; "mudo" não toca nada.
enum SphexToque {
    static func arquivo(_ nome: String) -> String { return nome + ".caf" }

    static func existe(_ nome: String) -> Bool {
        return !nome.isEmpty && Bundle.main.url(forResource: nome, withExtension: "caf") != nil
    }

    static func som(_ nome: String?) -> UNNotificationSound? {
        let n = nome ?? ""
        if n == "mudo" { return nil }
        guard existe(n) else { return UNNotificationSound.default }
        return UNNotificationSound(named: UNNotificationSoundName(rawValue: arquivo(n)))
    }
}

@objc(SphexNativePlugin)
public class SphexNativePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SphexNativePlugin"
    public let jsName = "SphexNative"
    private let movimento = CMMotionManager()
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "vibra", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cofreLe", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cofreGrava", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cofreApaga", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "faceId", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "icone", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "barra", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "barraSome", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ambiente", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "abre", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "compartilha", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "imagem", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "email", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "selo", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "inclina", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "widget", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ilhaInicia", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ilhaMuda", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ilhaRoteiro", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ilhaEncerra", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "avisa", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "avisosEstado", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "avisosPede", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "agenda", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "agendaLimpa", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ajustes", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "carteira", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "fotos", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "arquivoLe", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "arquivoGrava", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "arquivoApaga", returnType: CAPPluginReturnPromise)
    ]

    var pedidoFotos: CAPPluginCall?
    var pedidoCarteira: CAPPluginCall?
    var passeCarteira: PKPass?
    private var roteiro: Task<Void, Never>?
    private var folego: UIBackgroundTaskIdentifier = .invalid

    override public func load() {
        // o Keychain sobrevive à desinstalação: numa instalação nova, a sessão antiga não volta
        if !UserDefaults.standard.bool(forKey: "sphex.instalado") {
            SphexCofre.apagaTudo()
            UserDefaults.standard.set(true, forKey: "sphex.instalado")
        }
        NotificationCenter.default.addObserver(self, selector: #selector(recebeuAparelho(_:)),
                                               name: .capacitorDidRegisterForRemoteNotifications, object: nil)
        SphexAvisos.shared.aoTocar = { [weak self] abre in
            self?.notifyListeners("toqueAviso", data: ["abre": abre], retainUntilConsumed: true)
        }
        DispatchQueue.main.async { [weak self] in
            UNUserNotificationCenter.current().delegate = SphexAvisos.shared
            guard let web = self?.bridge?.webView else { return }
            web.scrollView.bounces = false
            web.scrollView.contentInsetAdjustmentBehavior = .never
            // app não dá zoom: nem com dois dedos, nem com toque duplo, nem ao focar um campo
            web.scrollView.minimumZoomScale = 1
            web.scrollView.maximumZoomScale = 1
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
        let r = SphexCofre.grava(k, v)
        if r == errSecSuccess { call.resolve() } else { call.reject("não gravou", String(r)) }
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

    // A hora e a bateria saem da frente enquanto a ilha desenhada pelo app está aberta.
    @objc func barraSome(_ call: CAPPluginCall) {
        let some = call.getBool("some") ?? false
        DispatchQueue.main.async {
            self.bridge?.statusBarAnimation = .fade
            self.bridge?.statusBarVisible = !some
            call.resolve()
        }
    }

    // O recibo do TestFlight tem outro nome: é assim que a apresentação some sozinha no app da loja.
    @objc func ambiente(_ call: CAPPluginCall) {
        call.resolve(["teste": Bundle.main.appStoreReceiptURL?.lastPathComponent == "sandboxReceipt"])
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
            self.folha(item, call)
        }
    }

    // Folha de compartilhar: responde só quando ela fecha, dizendo se a pessoa enviou ou desistiu.
    private func folha(_ item: Any, _ call: CAPPluginCall) {
        guard let base = bridge?.viewController, base.presentedViewController == nil else { call.resolve(["ok": false]); return }
        let folha = UIActivityViewController(activityItems: [item], applicationActivities: nil)
        folha.completionWithItemsHandler = { _, feito, _, _ in call.resolve(["ok": feito]) }
        base.present(folha, animated: true)
    }

    @objc func imagem(_ call: CAPPluginCall) {
        guard let texto = call.getString("dados"), let dados = Data(base64Encoded: texto), let img = UIImage(data: dados) else {
            call.resolve(["ok": false]); return
        }
        DispatchQueue.main.async { self.folha(img, call) }
    }

    // App de e-mail com a mensagem pronta. Quem aperta enviar é a pessoa.
    @objc func email(_ call: CAPPluginCall) {
        guard let s = call.getString("url"), let url = URL(string: s), url.scheme == "mailto" else { call.resolve(["ok": false]); return }
        DispatchQueue.main.async {
            UIApplication.shared.open(url, options: [:]) { ok in call.resolve(["ok": ok]) }
        }
    }

    // Inclinação do aparelho para o cartão em 3D (não pede permissão). Só fica ligada com o cartão na tela.
    @objc func inclina(_ call: CAPPluginCall) {
        let ligado = call.getBool("ligado") ?? false
        DispatchQueue.main.async {
            self.movimento.stopDeviceMotionUpdates()
            if ligado, self.movimento.isDeviceMotionAvailable {
                self.movimento.deviceMotionUpdateInterval = 1.0 / 30.0
                self.movimento.startDeviceMotionUpdates(to: .main) { [weak self] m, _ in
                    guard let g = m?.gravity else { return }
                    self?.notifyListeners("inclina", data: ["x": g.x, "y": g.y])
                }
            }
            call.resolve()
        }
    }

    @objc func widget(_ call: CAPPluginCall) {
        SphexResumo.grava(call.getString("dados") ?? "")
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve()
    }

    // Ilha Dinâmica: o iPhone só deixa criar com o app aberto e só mostra depois que a pessoa sai dele.
    // Com "alerta" o iPhone abre a ilha sozinho, com o cartão da venda; sem ele, só troca o que está dentro.
    private func estadoIlha(_ d: [String: Any]) -> SphexAtividade.ContentState {
        func t(_ k: String) -> String { return d[k] as? String ?? "" }
        return SphexAtividade.ContentState(tipo: t("tipo"), titulo: t("titulo"), valor: t("valor"), curto: t("curto"),
                                           pessoa: t("pessoa"), metodo: t("metodo"), hora: t("hora"), etapa: 1, idioma: d["idioma"] as? String)
    }

    private func mostraIlha(_ d: [String: Any]) async {
        var estado = estadoIlha(d)
        let abre = d["alerta"] as? Bool ?? false
        let corre = abre && estado.tipo == "venda"
        if corre { estado.etapa = 0 }
        let primeiro = ActivityContent(state: estado, staleDate: nil, relevanceScore: 100)
        let toque = d["som"] as? String ?? ""
        let somIlha: AlertConfiguration.AlertSound = SphexToque.existe(toque) ? .named(SphexToque.arquivo(toque)) : .default
        for a in Activity<SphexAtividade>.activities {
            if abre {
                let titulo = estado.titulo
                let texto = estado.valor
                await a.update(primeiro, alertConfiguration: AlertConfiguration(title: "\(titulo)", body: "\(texto)", sound: somIlha))
            } else {
                await a.update(primeiro)
            }
        }
        guard corre else { return }
        // a ilha termina de abrir e só então a barra corre até o "Pago"
        try? await Task.sleep(nanoseconds: 1_000_000_000)
        estado.etapa = 1
        let pago = ActivityContent(state: estado, staleDate: nil, relevanceScore: 100)
        for a in Activity<SphexAtividade>.activities { await a.update(pago) }
    }

    @objc func ilhaInicia(_ call: CAPPluginCall) {
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { call.resolve(["ok": false]); return }
        let d = call.getObject("dados") ?? [:]
        let conteudo = ActivityContent(state: estadoIlha(d), staleDate: nil)
        let atributos = SphexAtividade(vermelho: call.getString("tema") == "verm", tema: call.getString("tema"), inicio: Date())
        Task {
            for a in Activity<SphexAtividade>.activities { await a.end(nil, dismissalPolicy: .immediate) }
            do {
                _ = try Activity.request(attributes: atributos, content: conteudo, pushType: nil)
                call.resolve(["ok": true])
            } catch {
                call.resolve(["ok": false])
            }
        }
    }

    @objc func ilhaMuda(_ call: CAPPluginCall) {
        let d = call.getObject("dados") ?? [:]
        Task {
            await self.mostraIlha(d)
            call.resolve()
        }
    }

    // Ao sair do app o iPhone dá alguns segundos: dá para a ilha continuar mudando nesse tempo.
    @objc func ilhaRoteiro(_ call: CAPPluginCall) {
        let passos = (call.getArray("passos") ?? []).compactMap { $0 as? [String: Any] }
        DispatchQueue.main.async {
            self.paraRoteiro()
            self.folego = UIApplication.shared.beginBackgroundTask { self.paraRoteiro() }
            self.roteiro = Task {
                let inicio = Date()
                for p in passos {
                    let em = (p["em"] as? NSNumber)?.doubleValue ?? 0
                    if em > 31 || Task.isCancelled { break }
                    let falta = em - Date().timeIntervalSince(inicio)
                    try? await Task.sleep(nanoseconds: UInt64(max(0.05, falta) * 1_000_000_000))
                    if Task.isCancelled { break }
                    await self.mostraIlha(p)
                }
                DispatchQueue.main.async { self.paraRoteiro() }
            }
            call.resolve()
        }
    }

    private func paraRoteiro() {
        roteiro?.cancel()
        roteiro = nil
        if folego != .invalid {
            UIApplication.shared.endBackgroundTask(folego)
            folego = .invalid
        }
    }

    @objc func ilhaEncerra(_ call: CAPPluginCall) {
        DispatchQueue.main.async { self.paraRoteiro() }
        Task {
            for a in Activity<SphexAtividade>.activities { await a.end(nil, dismissalPolicy: .immediate) }
            call.resolve()
        }
    }

    // Aviso do próprio iPhone, na hora.
    @objc func avisa(_ call: CAPPluginCall) {
        let c = UNMutableNotificationContent()
        c.title = call.getString("titulo") ?? "SphexPay"
        c.subtitle = call.getString("selo") ?? ""
        c.body = call.getString("texto") ?? ""
        c.sound = SphexToque.som(call.getString("som"))
        c.threadIdentifier = call.getString("grupo") ?? "vendas"
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: UUID().uuidString, content: c, trigger: nil)) { erro in
            call.resolve(["ok": erro == nil])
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

    // Avisos programados. Grupos: "apresentacao" (até 50) e "dia" (até 10); o iPhone aceita 64 no total.
    private func grupoAgenda(_ call: CAPPluginCall) -> (String, Int) {
        return call.getString("grupo") == "dia" ? ("dia", 10) : ("apresentacao", 50)
    }

    @objc func agenda(_ call: CAPPluginCall) {
        let itens = call.getArray("itens") ?? []
        let (grupo, limite) = grupoAgenda(call)
        let central = UNUserNotificationCenter.current()
        for (i, item) in itens.prefix(limite).enumerated() {
            guard let d = item as? [String: Any], let em = (d["em"] as? NSNumber)?.doubleValue else { continue }
            let c = UNMutableNotificationContent()
            c.title = d["titulo"] as? String ?? "Venda aprovada"
            c.subtitle = d["selo"] as? String ?? ""
            c.body = d["texto"] as? String ?? ""
            c.sound = SphexToque.som(d["som"] as? String)
            if let abre = d["abre"] as? String { c.userInfo = ["abre": abre] }
            c.threadIdentifier = grupo
            let gatilho = UNTimeIntervalNotificationTrigger(timeInterval: max(1, em), repeats: false)
            central.add(UNNotificationRequest(identifier: "\(grupo)-\(i)", content: c, trigger: gatilho))
        }
        call.resolve()
    }

    @objc func agendaLimpa(_ call: CAPPluginCall) {
        let (grupo, limite) = grupoAgenda(call)
        let ids = (0..<limite).map { "\(grupo)-\($0)" }
        let central = UNUserNotificationCenter.current()
        central.removePendingNotificationRequests(withIdentifiers: ids)
        // A mensagem do dia que já chegou fica na Central de Notificações.
        if grupo != "dia" {
            central.removeDeliveredNotifications(withIdentifiers: ids)
            // Ao sair da conta, remove também os avisos imediatos do palco privado.
            // Avisos financeiros reais de outros grupos não são afetados.
            if call.getBool("limparEntregues") == true {
                central.getDeliveredNotifications { avisos in
                    let idsDoGrupo = avisos.filter { $0.request.content.threadIdentifier == grupo }.map { $0.request.identifier }
                    central.removeDeliveredNotifications(withIdentifiers: idsDoGrupo)
                    call.resolve()
                }
                return
            }
        }
        call.resolve()
    }

    @objc func ajustes(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let u = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(u) }
            call.resolve()
        }
    }
}

// Imagem pronta para a tela e arquivos guardados no aparelho.
extension SphexNativePlugin {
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
            // a sessão não entra na cópia de segurança do iPhone
            if u.lastPathComponent.hasPrefix("cofre-") {
                var alvo = u
                var v = URLResourceValues()
                v.isExcludedFromBackup = true
                try alvo.setResourceValues(v)
            }
            call.resolve()
        } catch {
            call.reject("não gravou")
        }
    }

    @objc func arquivoApaga(_ call: CAPPluginCall) {
        guard let u = caminho(call) else { call.reject("nome"); return }
        try? FileManager.default.removeItem(at: u)
        call.resolve()
    }
}

// Tela principal: registra o plugin antes de a página abrir.
class SphexViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(SphexNativePlugin())
    }
}
