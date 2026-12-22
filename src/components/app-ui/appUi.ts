// Chave de volta rápida do visual do app no site.
// - VITE_APP_UI=off na Vercel volta todos para o visual anterior (basta redeploy).
// - ?visual=anterior volta só neste aparelho; ?visual=novo religa.
import { liquidUiEnabled } from "../liquid/liquidUi";

const storageKey = "spx-app-ui", tintKey = "spx-app-tint";

export function appUiEnabled(): boolean {
  // Só existe dentro do painel novo; no painel antigo as telas continuam como sempre foram.
  if (import.meta.env.VITE_ENABLE_LIQUID_APP !== "true" && import.meta.env.VITE_ENABLE_LIQUID_PREVIEW !== "true") return false;
  if (import.meta.env.VITE_APP_UI === "off" || !liquidUiEnabled()) return false;
  try {
    const param = new URLSearchParams(location.search).get("visual");
    if (param === "anterior") localStorage.setItem(storageKey, "off");
    if (param === "novo") localStorage.removeItem(storageKey);
    return localStorage.getItem(storageKey) !== "off";
  } catch {
    return true;
  }
}

// Cor da carteira, dos botões e dos gráficos: as duas opções que o app tem.
export type AppTint = "blue" | "red";
export function readTint(): AppTint {
  try { return localStorage.getItem(tintKey) === "red" ? "red" : "blue"; } catch { return "blue"; }
}
export function applyTint(tint: AppTint) {
  document.documentElement.setAttribute("data-ax-tint", tint);
  try { localStorage.setItem(tintKey, tint); } catch { /* sem armazenamento */ }
}

export const calmMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
