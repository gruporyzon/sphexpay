import Capacitor
import PhotosUI
import UIKit

// Galeria do iPhone com várias fotos de uma vez. O app só recebe as fotos escolhidas.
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
}
