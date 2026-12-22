// Cartões da conta: só a arte. O que muda aqui muda no app do iPhone.
import { useRef } from "react";
import { ImagePlus, X } from "lucide-react";
import { Modal } from "../ui";
import { MAX_CARDS, type useAppCards } from "./CardHolder";
import { tapFeedback } from "../../lib/tapFeedback";

export function CardManager({ wallet, onClose }: { wallet: ReturnType<typeof useAppCards>; onClose: () => void }) {
  const input = useRef<HTMLInputElement>(null), { cards, saving, error, add, remove } = wallet;
  return (
    <Modal title="Meus cartões" className="ax-cards-modal" onClose={onClose}>
      <p className="ax-hint">Ficam na sua conta e aparecem no site e no app do iPhone.</p>
      {cards.length > 0 && <ul className="ax-card-list">{cards.map((card, i) => <li key={card.id}><img src={card.src} alt={`Cartão ${i + 1}`} /><button type="button" aria-label={`Tirar o cartão ${i + 1}`} disabled={saving} onClick={() => { tapFeedback(); void remove(card.id); }}><X size={15} /></button></li>)}</ul>}
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(event) => { const files = [...(event.target.files ?? [])]; event.target.value = ""; if (files.length) void add(files); }} />
      {cards.length < MAX_CARDS && <button type="button" className="ax-button" disabled={saving} onClick={() => input.current?.click()}><ImagePlus size={17} />{saving ? "Guardando…" : "Adicionar cartão"}</button>}
      {error && <p className="ax-hint is-bad" role="alert">{error}</p>}
      <p className="ax-hint">Use só a arte do cartão, sem número nem código de segurança.</p>
    </Modal>
  );
}
