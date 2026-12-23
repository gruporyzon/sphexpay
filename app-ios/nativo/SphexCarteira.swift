import Capacitor
import PassKit
import UIKit

// Cartão Sphex na Carteira da Apple. O passe vem pronto e assinado do servidor; aqui só se abre a tela da Apple.
extension SphexNativePlugin: PKAddPassesViewControllerDelegate {
    @objc func carteira(_ call: CAPPluginCall) {
        guard let texto = call.getString("passe"), let dados = Data(base64Encoded: texto) else { call.resolve(["erro": "passe"]); return }
        DispatchQueue.main.async {
            guard PKAddPassesViewController.canAddPasses() else { call.resolve(["erro": "indisponivel"]); return }
            guard self.pedidoCarteira == nil, let base = self.bridge?.viewController else { call.resolve(["erro": "ocupado"]); return }
            guard let passe = try? PKPass(data: dados), let tela = PKAddPassesViewController(pass: passe) else { call.resolve(["erro": "passe"]); return }
            self.pedidoCarteira = call
            self.passeCarteira = passe
            tela.delegate = self
            base.present(tela, animated: true)
        }
    }

    public func addPassesViewControllerDidFinish(_ controller: PKAddPassesViewController) {
        let call = pedidoCarteira
        let passe = passeCarteira
        pedidoCarteira = nil
        passeCarteira = nil
        controller.dismiss(animated: true) {
            let tem = passe.map { PKPassLibrary().containsPass($0) } ?? false
            call?.resolve(["tem": tem])
        }
    }
}
