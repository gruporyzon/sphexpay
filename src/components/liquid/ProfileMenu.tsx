import { AvatarFace } from "../app-ui/AvatarFace";
import { appUiEnabled } from "../app-ui/appUi";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Bell,
  Presentation,
  Building2,
  ChevronRight,
  CircleHelp,
  LogOut,
  Monitor,
  Moon,
  Sun,
  UserRound,
  X,
} from "lucide-react";
import { GlassSelect } from "./GlassSelect";
import { liquidUiEnabled } from "./liquidUi";
import { G } from "./glyphs";
import { tapFeedback } from "../../lib/tapFeedback";

const lm = liquidUiEnabled();
import type { Theme } from "./model";
export function ProfileMenu({
  theme,
  setTheme,
  onAction,
  placement = "header", identity, accounts, account, onAccount, presentation, presenting,
}: {
  theme: Theme;
  setTheme: (t: Theme) => void;
  onAction: (s: string) => void;
  placement?: "header" | "sidebar";
  identity?: {name:string;email:string;account:string};
  accounts?: {value:string;label:string}[]; account?:string; onAccount?:(value:string)=>void; presentation?:boolean; presenting?:boolean;
}) {
  const [open, setOpen] = useState(false),
    [anchor, setAnchor] = useState({ top: 64, right: 16, left: 16, bottom: 16 }),
    [mobile, setMobile] = useState(
      () => matchMedia("(max-width: 767px)").matches,
    ),
    reduced = useReducedMotion(),
    trigger = useRef<HTMLButtonElement>(null),
    dialog = useRef<HTMLElement>(null);
  useEffect(() => {
    const m = matchMedia("(max-width: 767px)"),
      change = () => setMobile(m.matches);
    m.addEventListener("change", change);
    return () => m.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    if (!open) return;
    dialog.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
      if (e.key === "Tab") {
        const controls =
          dialog.current?.querySelectorAll<HTMLButtonElement>("button");
        if (!controls?.length) return;
        const first = controls[0],
          last = controls[controls.length - 1];
        if (
          e.shiftKey &&
          (document.activeElement === first ||
            document.activeElement === dialog.current)
        ) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open]);
  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };
  const name=identity?.name??"Ronaldy Rodríguez", initials=name.trim().split(/\s+/).slice(0,2).map(part=>part[0]?.toUpperCase()).join("");
  const items = [
    { label: "Perfil", icon: UserRound },
    { label: "Dados da empresa", icon: Building2 },
    { label: "Notificações", icon: Bell },
    { label: "Suporte", icon: CircleHelp },
    { label: "Sair", icon: LogOut },
  ];
  return (
    <div className={"spx-profile-root spx-profile-"+placement}>
      <button
        className="spx-profile-trigger"
        aria-label={placement === "sidebar" ? "Abrir perfil na barra lateral" : "Abrir menu do perfil"}
        aria-expanded={open}
        aria-haspopup="dialog"
        ref={trigger}
        onClick={() => {
          const r = trigger.current?.getBoundingClientRect();
          if (r)
            setAnchor({
              top: r.bottom + 10,
              right: Math.max(12, window.innerWidth - r.right),
              left: Math.min(r.right + 12, window.innerWidth - 318),
              bottom: Math.max(12, window.innerHeight - r.bottom),
            });
          setOpen((v) => !v);
        }}
      >
        <span className="spx-avatar">{appUiEnabled() ? <AvatarFace initials={initials} /> : initials}</span>
        <span className="spx-profile-label">
          <b>{name.split(" ")[0]}</b>
          <small>{identity?.account ?? (placement === "sidebar" ? "Plano demonstrativo" : "Minha conta")}</small>
        </span>
        <ChevronRight size={15} />
      </button>
      {createPortal(
        <AnimatePresence>
          {open && (
            <>
              <motion.div
                className="spx-dialog-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={close}
              />
              <motion.section
                ref={dialog}
                tabIndex={-1}
                role="dialog"
                aria-modal="true"
                aria-label="Menu do perfil"
                className={"spx-profile-menu " + (mobile ? "spx-sheet" : "")}
                style={
                  mobile
                    ? undefined
                    : placement === "sidebar"
                      ? {position: "fixed", left: anchor.left, right: "auto", top: "auto", bottom: anchor.bottom, transformOrigin: "bottom left", maxHeight: "calc(100dvh - 24px)", overflowY: "auto"}
                      : {
                        position: "fixed",
                        top: anchor.top,
                        right: anchor.right,
                      }
                }
                initial={
                  reduced
                    ? { opacity: 0 }
                    : mobile
                      ? { y: "100%" }
                      : { opacity: 0, scale: 0.6 }
                }
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={mobile ? { y: "100%" } : { opacity: 0, scale: 0.6 }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 420, damping: 32 }
                }
                drag={mobile && !reduced ? "y" : false}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0, bottom: 0.65 }}
                onDragEnd={(_, i) => {
                  if (i.offset.y > 65 || i.velocity.y > 450) close();
                }}
              >
                {mobile && <div className="spx-handle" />}
                <header>
                  <span className="spx-avatar large">{appUiEnabled() ? <AvatarFace initials={initials} /> : initials}</span>
                  <div>
                    <b>{name}</b>
                    <small>{identity?.email??"ronaldy@exemplo.com"}</small>
                    <small>{identity?.account??"Conta demonstrativa"}</small>
                  </div>
                  <button
                    className="spx-icon-button"
                    aria-label="Fechar menu"
                    onClick={close}
                  >
                    <X size={18} />
                  </button>
                </header>
                {lm ? (
                  <>
                    <div className="lq-menu-group">
                      {[{ label: "Perfil", icon: G.profile }, { label: "Dados da empresa", icon: G.company }, ...(presentation ? [{ label: "Apresentação", icon: G.presentation }] : [])].map(({ label, icon: Icon }) => (
                        <button type="button" className="spx-menu-row" key={label} onClick={() => { tapFeedback(); close(); onAction(label); }}>
                          <span className="lq-app-icon is-small" style={{ "--tint": label === "Perfil" ? "#0080ff" : label === "Apresentação" ? "#ff9f0a" : "#8e8e93" } as React.CSSProperties}><Icon size={18} weight="fill" /></span>
                          {label === "Apresentação" && presenting ? "Encerrar apresentação" : label}
                          <G.chevron size={14} />
                        </button>
                      ))}
                    </div>
                    {accounts && accounts.length > 1 && account && onAccount && <div className="spx-profile-account"><label>Conta ativa</label><GlassSelect label="Alternar conta" className="spx-chip" value={account} options={accounts} onChange={value => { close(); onAccount(value); }} /></div>}
                    <div className="lq-menu-caption">Aparência</div>
                    <div className="lq-theme-switch" role="group" aria-label="Tema">
                      {([{ id: "light", label: "Claro", icon: G.sun }, { id: "dark", label: "Escuro", icon: G.moon }, { id: "system", label: "Sistema", icon: G.system }] as const).map(({ id, label, icon: Icon }) => (
                        <button type="button" key={id} aria-pressed={theme === id} onClick={() => { tapFeedback(); setTheme(id); }}>
                          {theme === id && <motion.i layoutId="lq-theme-thumb" className="lq-theme-thumb" transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 38 }} />}
                          <Icon size={16} weight={theme === id ? "fill" : "regular"} />
                          {label}
                        </button>
                      ))}
                    </div>
                    <div className="lq-menu-group">
                      {[{ label: "Notificações", icon: G.notifications, tint: "#ff453a" }, { label: "Suporte", icon: G.support, tint: "#636366" }].map(({ label, icon: Icon, tint }) => (
                        <button type="button" className="spx-menu-row" key={label} onClick={() => { tapFeedback(); close(); onAction(label); }}>
                          <span className="lq-app-icon is-small" style={{ "--tint": tint } as React.CSSProperties}><Icon size={18} weight="fill" /></span>
                          {label}
                          <G.chevron size={14} />
                        </button>
                      ))}
                    </div>
                    <div className="lq-menu-group">
                      <button type="button" className="spx-menu-row spx-negative" onClick={() => { close(); onAction("Sair"); }}>
                        <span className="lq-app-icon is-small" style={{ "--tint": "#ff3b30" } as React.CSSProperties}><G.signOut size={18} weight="bold" /></span>
                        Sair da conta
                      </button>
                    </div>
                  </>
                ) : (<>
                {items.slice(0, 2).map(({ label, icon: Icon }, i) => (
                  <motion.button
                    initial={reduced ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="spx-menu-row"
                    key={label}
                    onClick={() => {
                      close();
                      onAction(label);
                    }}
                  >
                    <Icon size={18} />
                    {label}
                    <ChevronRight size={15} />
                  </motion.button>
                ))}
                {presentation && <button type="button" className="spx-menu-row" onClick={()=>{close();onAction("Apresentação");}}><Presentation size={18}/>Apresentação<ChevronRight size={15}/></button>}
                {accounts && accounts.length>1 && account && onAccount && <div className="spx-profile-account"><label>Conta ativa</label><GlassSelect label="Alternar conta" className="spx-chip" value={account} options={accounts} onChange={value=>{close();onAccount(value);}}/></div>}
                <div className="spx-theme-control">
                  <label>Tema</label>
                  <div role="group" aria-label="Tema">
                    {(
                      [
                        { id: "light", label: "Claro", icon: Sun },
                        { id: "dark", label: "Escuro", icon: Moon },
                        { id: "system", label: "Sistema", icon: Monitor },
                      ] as const
                    ).map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        aria-pressed={theme === id}
                        onClick={() => setTheme(id)}
                      >
                        <Icon size={15} />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                {items.slice(2).map(({ label, icon: Icon }, i) => (
                  <motion.button
                    initial={reduced ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: (i + 2) * 0.03 }}
                    className={
                      "spx-menu-row " + (label === "Sair" ? "spx-negative" : "")
                    }
                    key={label}
                    onClick={() => {
                      close();
                      onAction(label);
                    }}
                  >
                    <Icon size={18} />
                    {label}
                    <ChevronRight size={15} />
                  </motion.button>
                ))}
                </>)}
              </motion.section>
            </>
          )}
        </AnimatePresence>,
        trigger.current?.closest(".spx-liquid") || document.body,
      )}
    </div>
  );
}
