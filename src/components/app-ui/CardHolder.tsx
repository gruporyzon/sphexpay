// Cartões dentro do porta-cartões de vidro. Se a pessoa já guardou cartões pelo app, são eles que aparecem aqui.
import { useEffect, useState, type CSSProperties } from "react";
import { supabase } from "../../lib/supabase";
import { tapFeedback } from "../../lib/tapFeedback";
import { Money } from "./parts";
import { BrandMark } from "./Wallet";

export type HolderCard = { key: string; label: string; note: string; cents: number | null };
type Picture = { id: string; src: string };
const clean = (value: unknown): Picture[] => (Array.isArray(value) ? value : []).filter((card): card is Picture => Boolean(card) && /^[\w-]{8,40}$/.test(card.id) && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(card.src)).slice(0, 8);

export function useAppCards(userId: string | null | undefined) {
  const [cards, setCards] = useState<Picture[]>([]);
  useEffect(() => {
    if (!userId || !supabase) return;
    let active = true;
    // Só leitura. Se a tabela ou a internet falhar, ficam os cartões com os saldos.
    void supabase.from("app_wallet_cards").select("cards").eq("user_id", userId).maybeSingle().then(({ data }) => { if (active) setCards(clean((data as { cards?: unknown } | null)?.cards)); }, () => {});
    return () => { active = false; };
  }, [userId]);
  return cards;
}

// Contorno do vidro: ombros altos e um recorte no meio, por onde os cartões aparecem.
const edge = "M.6 22Q.6.6 22 .6H101C120 .6 122 27 160 27H236C274 27 276 .6 295 .6H374Q395.4.6 395.4 22V60Q395.4 91.4 364 91.4H32Q.6 91.4 .6 60Z";
export function CardHolder({ cards, pictures = [], hidden = false }: { cards: HolderCard[]; pictures?: Picture[]; hidden?: boolean }) {
  const keys = pictures.length ? pictures.map((item) => item.id) : cards.map((item) => item.key), signature = keys.join("|");
  const [order, setOrder] = useState(keys), [leaving, setLeaving] = useState<string | null>(null);
  useEffect(() => { setOrder(signature.split("|")); }, [signature]);
  useEffect(() => { if (!leaving) return; const timer = setTimeout(() => setLeaving(null), 620); return () => clearTimeout(timer); }, [leaving]);
  const bring = (key: string) => {
    tapFeedback();
    if (order[0] === key) { if (order.length > 1) { setLeaving(order[1]); setOrder([...order.slice(1), key]); } return; }
    setLeaving(key);
    setOrder([key, ...order.filter((item) => item !== key)]);
  };
  const step = keys.length < 4 ? 38 : keys.length < 5 ? 30 : keys.length < 7 ? 20 : 15;
  return (
    <div className="ax-holder" style={{ "--n": keys.length - 1, "--step": step + "px" } as CSSProperties}>
      {[...keys].map((key) => {
        const place = Math.max(0, order.indexOf(key)), picture = pictures.find((item) => item.id === key), card = cards.find((item) => item.key === key);
        return (
          <button type="button" key={key} className={"ax-holder-card" + (leaving === key ? " is-moving" : "")} data-card={card?.key} style={{ "--o": place, zIndex: 20 - place } as CSSProperties} aria-label={picture ? `Cartão ${place + 1} de ${keys.length}` : card?.label} aria-current={place === 0} onClick={() => bring(key)}>
            {picture ? <img src={picture.src} alt="" /> : card && <><span className="ax-holder-top"><BrandMark size={26} /><span>{card.label}</span></span><span className="ax-holder-base"><small>{card.note}</small><b>{hidden ? "••••••" : card.cents === null ? "—" : <Money cents={card.cents} />}</b></span></>}
          </button>
        );
      })}
      <i className="ax-holder-back" aria-hidden="true" />
      <span className="ax-holder-glass" aria-hidden="true"><svg viewBox="0 0 396 92" preserveAspectRatio="none"><defs><linearGradient id="ax-holder-edge" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset=".32" stopColor="#fff" stopOpacity=".34" /><stop offset=".7" stopColor="#fff" stopOpacity=".12" /><stop offset="1" stopColor="#fff" stopOpacity=".55" /></linearGradient><linearGradient id="ax-holder-fill" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff" stopOpacity=".2" /><stop offset=".4" stopColor="#fff" stopOpacity=".05" /><stop offset="1" stopColor="#fff" stopOpacity=".13" /></linearGradient></defs><path d={edge} fill="url(#ax-holder-fill)" stroke="url(#ax-holder-edge)" strokeWidth="1.2" vectorEffect="non-scaling-stroke" /></svg></span>
    </div>
  );
}
