import Capacitor
import UIKit

// Plano B da galeria: uma foto por vez. Usado só se o Xcode do build não tiver a galeria de várias fotos.
extension SphexNativePlugin: UIImagePickerControllerDelegate, UINavigationControllerDelegate {
    @objc func fotos(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let tela = self.bridge?.viewController, self.pedidoFotos == nil,
                  UIImagePickerController.isSourceTypeAvailable(.photoLibrary) else { call.resolve(["fotos": []]); return }
            self.pedidoFotos = call
            let galeria = UIImagePickerController()
            galeria.sourceType = .photoLibrary
            galeria.delegate = self
            galeria.isModalInPresentation = true
            tela.present(galeria, animated: true)
        }
    }

    public func imagePickerController(_ picker: UIImagePickerController, didFinishPickingMediaWithInfo info: [UIImagePickerController.InfoKey: Any]) {
        picker.dismiss(animated: true)
        let foto = (info[.originalImage] as? UIImage).flatMap { SphexNativePlugin.reduz($0) }
        pedidoFotos?.resolve(["fotos": foto.map { [$0] } ?? []])
        pedidoFotos = nil
    }

    public func imagePickerControllerDidCancel(_ picker: UIImagePickerController) {
        picker.dismiss(animated: true)
        pedidoFotos?.resolve(["fotos": []])
        pedidoFotos = nil
    }
}
