import { useProfilePhoto } from "../../hooks/useProfilePhoto";
/** Foto da conta (a mesma do app) ou as iniciais. */
export function AvatarFace({ initials }: { initials: string }) { const { url } = useProfilePhoto(); return url ? <img className="ax-face" src={url} alt="" /> : <>{initials}</>; }
