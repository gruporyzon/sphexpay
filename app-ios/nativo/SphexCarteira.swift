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

    // Selo oficial da Apple (PKAddPassButton), no idioma do iPhone, como imagem para a tela do app.
    // Se o desenho vier vazio, devolve nada e o app mostra o botão dele.
    @objc func selo(_ call: CAPPluginCall) {
        let escuro = call.getBool("escuro") ?? true
        DispatchQueue.main.async {
            guard let base = self.bridge?.viewController?.view else { call.resolve([:]); return }
            let botao = PKAddPassButton(addPassButtonStyle: escuro ? .blackOutline : .black)
            botao.sizeToFit()
            var tam = botao.bounds.size
            if tam.width < 100 || tam.height < 30 { tam = CGSize(width: 180, height: 56) }
            botao.frame = CGRect(x: -2000, y: 0, width: tam.width, height: tam.height)
            base.addSubview(botao)
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.08) {
                let formato = UIGraphicsImageRendererFormat()
                formato.scale = 3
                formato.opaque = false
                var desenhou = false
                let img = UIGraphicsImageRenderer(size: tam, format: formato).image { _ in
                    desenhou = botao.drawHierarchy(in: CGRect(origin: .zero, size: tam), afterScreenUpdates: true)
                }
                botao.removeFromSuperview()
                guard desenhou, Self.temDesenho(img), let png = img.pngData() else { call.resolve([:]); return }
                call.resolve(["imagem": png.base64EncodedString(), "largura": Double(tam.width), "altura": Double(tam.height)])
            }
        }
    }

    // O selo tem fundo preto e texto claro: sem as duas coisas, não desenhou.
    private static func temDesenho(_ img: UIImage) -> Bool {
        guard let cg = img.cgImage else { return false }
        let w = 60, h = 20
        var px = [UInt8](repeating: 0, count: w * h * 4)
        let ok: Bool = px.withUnsafeMutableBytes { b in
            guard let c = CGContext(data: b.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
                                    space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return false }
            c.draw(cg, in: CGRect(x: 0, y: 0, width: w, height: h))
            return true
        }
        guard ok else { return false }
        var escuros = 0, claros = 0
        for i in stride(from: 0, to: px.count, by: 4) where px[i + 3] > 200 {
            let luz = (Int(px[i]) + Int(px[i + 1]) + Int(px[i + 2])) / 3
            if luz < 40 { escuros += 1 } else if luz > 110 { claros += 1 }
        }
        return escuros > w * h / 4 && claros > 20
    }
}
