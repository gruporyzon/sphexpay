// Configurações no estilo dos Ajustes do iPhone (mesmo padrão do Speed Club):
// lista agrupada com ícones coloridos; no computador o detalhe abre ao lado,
// no celular a seção desliza por cima com botão de voltar.
import { AvatarFace } from "../app-ui/AvatarFace";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useAuth } from "../../hooks/useAuth";
import { tapFeedback } from "../../lib/tapFeedback";
import { useTranslation } from "../../i18n";
import { G, type Glyph } from "./glyphs";

type Meta = { icon: Glyph; tint: string; label?: string; detail: string };
const meta: Record<string, Meta> = {
  "Perfil": { icon: G.profile, tint: "#0a84ff", detail: "Nome, foto e idioma" },
  "Empresa": { icon: G.company, tint: "#8e8e93", detail: "Dados da verificação" },
  "Equipe": { icon: G.team, tint: "#5e5ce6", detail: "Convites e acessos" },
  "Segurança": { icon: G.security, tint: "#34c759", detail: "Verificação em duas etapas e sessões" },
  "Dados bancários": { icon: G.payouts, tint: "#30b0c7", detail: "Conta de recebimento" },
  "Preferências": { icon: G.preferences, tint: "#ff375f", label: "Aparência e preferências", detail: "Tema, idioma e navegação" },
  "Notificações": { icon: G.notifications, tint: "#ff453a", detail: "Avisos de venda e lembretes" },
  "Sons e voz": { icon: G.sound, tint: "#ff2d55", detail: "Som da venda e voz" },
  "Aplicativo": { icon: G.app, tint: "#0080ff", detail: "Instalar no celular e no computador" },
  "Apresentação": { icon: G.presentation, tint: "#ff9f0a", detail: "Painel para demonstrar vendas" },
  "Integrações futuras": { icon: G.integrations, tint: "#bf5af2", label: "Integrações", detail: "Webhooks e conexões" },
  "Dados": { icon: G.data, tint: "#636366", detail: "Restaurar dados locais" },
  "Demo": { icon: G.bolt, tint: "#ffd60a", label: "Modo de testes", detail: "Controles de simulação" },
};
const groups: { label: string; names: string[] }[] = [
  { label: "Conta", names: ["Perfil", "Empresa", "Equipe", "Segurança", "Dados bancários"] },
  { label: "Aplicativo", names: ["Preferências", "Notificações", "Sons e voz", "Aplicativo"] },
  { label: "Avançado", names: ["Apresentação", "Integrações futuras", "Dados", "Demo"] },
];

function useNarrow() {
  const [narrow, setNarrow] = useState(() => matchMedia("(max-width: 1023px)").matches);
  useEffect(() => {
    const media = matchMedia("(max-width: 1023px)"), sync = () => setNarrow(media.matches);
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  return narrow;
}

export function LiquidSettings<S extends string>({ available, tab, requested, onChoose, onBack, wide, children }: {
  available: S[];
  tab: S;
  requested: string | null;
  onChoose: (name: S) => void;
  onBack: () => void;
  wide?: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const narrow = useNarrow();
  const reduced = useReducedMotion();
  const showDetail = !narrow || !!requested;
  const name = String(user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Minha conta");
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
  const label = (section: string) => t(meta[section]?.label ?? section);
  const current = meta[tab];
  const spring = reduced ? { duration: 0 } : { type: "spring" as const, stiffness: 420, damping: 38 };

  const list = (
    <nav className="lq-settings-list" aria-label={t("Seções das configurações")}>
      <button type="button" className="lq-settings-account" onClick={() => { tapFeedback(); onChoose("Perfil" as S); }}>
        <span className="lq-settings-avatar"><AvatarFace initials={initials} /></span>
        <span>
          <b>{name}</b>
          <small>{user?.email}</small>
        </span>
        <G.chevron size={14} />
      </button>
      {groups.map((group) => {
        const names = group.names.filter((section) => available.includes(section as S));
        if (!names.length) return null;
        return (
          <section key={group.label}>
            <h2>{t(group.label)}</h2>
            <div className="lq-settings-group">
              {names.map((section) => {
                const item = meta[section], Icon = item.icon, selected = !narrow && tab === section;
                return (
                  <button
                    type="button"
                    key={section}
                    aria-current={selected ? "page" : undefined}
                    className={selected ? "is-selected" : undefined}
                    onClick={() => { tapFeedback(); onChoose(section as S); }}
                  >
                    <span className="lq-app-icon is-small" style={{ "--tint": item.tint } as CSSProperties}><Icon size={18} weight="fill" /></span>
                    <span className="lq-settings-row-text">
                      <span>{label(section)}</span>
                      <small>{t(item.detail)}</small>
                    </span>
                    <G.chevron size={14} />
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </nav>
  );

  const detail = (
    <motion.section
      key={tab}
      className={"lq-settings-detail" + (wide ? " is-wide" : "")}
      initial={reduced ? false : narrow ? { x: "100%", opacity: 1 } : { opacity: 0, y: 10 }}
      animate={{ x: 0, y: 0, opacity: 1 }}
      exit={narrow ? { x: "100%" } : { opacity: 0 }}
      transition={spring}
    >
      {narrow && (
        <button type="button" className="lq-settings-back" onClick={() => { tapFeedback(); onBack(); }}>
          <G.back size={18} /> {t("Configurações")}
        </button>
      )}
      <header className="lq-settings-detail-head">
        {current && <span className="lq-app-icon" style={{ "--tint": current.tint } as CSSProperties}><current.icon size={26} weight="fill" /></span>}
        <div>
          <h1>{label(tab)}</h1>
          {current && <p>{t(current.detail)}</p>}
        </div>
      </header>
      <div className="lq-settings-body">{children}</div>
    </motion.section>
  );

  return (
    <div className="lq-settings page-enter">
      {(!narrow || !showDetail) && (
        <div className="lq-settings-side">
          {(!narrow || !showDetail) && <h1 className="lq-settings-title">{t("Configurações")}</h1>}
          {list}
        </div>
      )}
      <AnimatePresence mode="popLayout" initial={false}>{showDetail && detail}</AnimatePresence>
    </div>
  );
}
