// Foto de perfil: um JPEG pequeno e quadrado que cabe na conta e abre igual no site e no app.
import { profileStorageService } from "../../services/profileStorageService";

const size = 384;
export async function squareJpeg(source: Blob, width = size, height = size, quality = 0.86): Promise<string> {
  const image = await createImageBitmap(source), scale = Math.max(width / image.width, height / image.height), canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#111"; ctx.fillRect(0, 0, width, height); ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, (width - image.width * scale) / 2, (height - image.height * scale) / 2, image.width * scale, image.height * scale);
  image.close();
  return canvas.toDataURL("image/jpeg", quality);
}
export async function avatarText(): Promise<string | null> { const saved = await profileStorageService.get().catch(() => undefined); return saved ? squareJpeg(saved.blob) : null; }
const toBlob = (text: string) => { const bytes = atob(text.slice(text.indexOf(",") + 1)), data = new Uint8Array(bytes.length); for (let i = 0; i < bytes.length; i++) data[i] = bytes.charCodeAt(i); return new Blob([data], { type: "image/jpeg" }); };
export async function applyAvatar(text: string | null) {
  try { if (text && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(text)) await profileStorageService.save(toBlob(text), "account"); else if (!text) await profileStorageService.remove("account"); } catch { /* sem armazenamento neste navegador */ }
}
