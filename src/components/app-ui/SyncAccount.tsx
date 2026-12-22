// Liga esta aba à conta e aplica o que mudou no app do iPhone: idioma e foto. Cartões e apresentação têm seus próprios ouvintes.
import { useEffect } from "react";
import { useAppLocale, normalizeAppLocale } from "../../i18n/localeStore";
import { connectAccount, onAccountSync, shareChange, syncedRow } from "../../services/accountSync";
import { profileStorageService } from "../../services/profileStorageService";
import { applyAvatar, avatarText } from "./avatar";

export function SyncAccount({ userId }: { userId: string }) {
  useEffect(() => {
    let applying = false, localeAt = 0, avatarAt = 0;
    const stop = connectAccount(userId);
    const offSync = onAccountSync((row) => {
      if (row.locale && row.locale_at > localeAt) { localeAt = row.locale_at; applying = true; useAppLocale.getState().setLocale(normalizeAppLocale(row.locale)); applying = false; }
      if (row.avatar_at > avatarAt) { avatarAt = row.avatar_at; void applyAvatar(row.avatar); }
    });
    const offLocale = useAppLocale.subscribe((state, before) => { if (!applying && state.locale !== before.locale) localeAt = shareChange("locale", state.locale); });
    const photo = (event: Event) => { if ((event as CustomEvent).detail === "account") return; void avatarText().then((text) => { avatarAt = shareChange("avatar", text); }); };
    addEventListener("sphexpay-profile-photo", photo);
    // Quem já tinha foto ou idioma só neste navegador leva para a conta uma vez.
    const first = setTimeout(() => {
      const row = syncedRow();
      if (!row.locale_at && useAppLocale.getState().locale !== "pt-BR") localeAt = shareChange("locale", useAppLocale.getState().locale);
      if (!row.avatar_at) void profileStorageService.get().then((saved) => { if (saved && !syncedRow().avatar_at) photo(new Event("photo")); }).catch(() => {});
    }, 6000);
    return () => { clearTimeout(first); offSync(); offLocale(); removeEventListener("sphexpay-profile-photo", photo); stop(); };
  }, [userId]);
  return null;
}
