import {
  ArrowDownLeft,
  ArrowUpRight,
  CreditCard,
  QrCode,
  ScanBarcode,
} from "lucide-react";
import { money, type Transaction, type Currency } from "./model";
export function TransactionRow({
  transaction: t,
  currency,
  onSelect,
}: {
  transaction: Transaction;
  currency: Currency;
  onSelect: () => void;
}) {
  const Icon =
    t.method === "Pix"
      ? QrCode
      : t.method === "Cartão"
        ? CreditCard
        : ScanBarcode;
  return (
    <button className="spx-transaction-row" onClick={onSelect}>
      <div className="spx-tx-person">
        <span className="spx-tx-icon">
          <Icon size={17} />
        </span>
        <span>
          <b>{t.name}</b>
          <small>{t.product}</small>
        </span>
      </div>
      <span className="spx-tx-method">{t.method}</span>
      <span
        className={
          "spx-status " +
          (t.status === "Aprovada"
            ? "paid"
            : t.status === "Recusada"
              ? "failed"
              : "pending")
        }
      >
        {t.status === "Aprovada" ? (
          <ArrowDownLeft size={13} />
        ) : t.status === "Recusada" ? (
          <ArrowUpRight size={13} />
        ) : (
          <i />
        )}
        {t.status}
      </span>
      <strong>{money(t.amount, currency)}</strong>
      <span className="spx-tx-time">{t.time}</span>
    </button>
  );
}
