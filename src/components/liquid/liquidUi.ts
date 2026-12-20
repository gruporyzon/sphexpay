// Chave de volta rápida do visual novo dos módulos (Liquid UI).
// - VITE_LIQUID_UI=off na Vercel desliga para todos (basta redeploy, sem mudar código).
// - ?ui=classic na URL desliga só neste aparelho; ?ui=liquid religa.
const storageKey = "spx-liquid-ui";

export function liquidUiEnabled(): boolean {
  if (import.meta.env.VITE_LIQUID_UI === "off") return false;
  try {
    const param = new URLSearchParams(location.search).get("ui");
    if (param === "classic") localStorage.setItem(storageKey, "off");
    if (param === "liquid") localStorage.removeItem(storageKey);
    return localStorage.getItem(storageKey) !== "off";
  } catch {
    return true;
  }
}
