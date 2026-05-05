import type { Transaction } from "../types";
import { dirClass, formatDateTime, yen, yenPrec } from "../utils/format";

interface Props {
  items: Transaction[];
  flashId?: number | null;
}

export const TradeLog = ({ items, flashId }: Props) => {
  if (!items.length) {
    return (
      <div className="empty-state">
        <span>// LEDGER EMPTY</span>
        <div><span className="dot-line" /></div>
        <span style={{ fontSize: 10, opacity: 0.6 }}>NO TRANSACTIONS RECORDED</span>
      </div>
    );
  }
  return (
    <div className="tradelog">
      <div className="tradelog-row head">
        <div>TIMESTAMP</div>
        <div>SIDE</div>
        <div>TICKER</div>
        <div className="tradelog-num">QTY</div>
        <div className="tradelog-num">FILL</div>
        <div className="tradelog-num">NOTIONAL</div>
        <div className="tradelog-num">REALIZED</div>
        <div>RATIONALE</div>
      </div>
      {items.map((t) => {
        const pnlClass = dirClass(t.realized_pnl);
        const flash = flashId === t.id;
        return (
          <div
            key={t.id}
            className={`tradelog-row ${flash ? "flash" : ""}`}
          >
            <div className="tradelog-time">{formatDateTime(t.ts)}</div>
            <div>
              <span className={`tradelog-side ${t.side === "BUY" ? "buy" : "sell"}`}>
                {t.side === "BUY" ? "BUY" : "SELL"}
              </span>
            </div>
            <div className="tradelog-ticker">{t.ticker}</div>
            <div className="tradelog-num">{t.quantity.toLocaleString()}</div>
            <div className="tradelog-num">{yenPrec(t.price)}</div>
            <div className="tradelog-num">{yen(t.total)}</div>
            <div className={`tradelog-num ${pnlClass}`}>
              {t.side === "SELL" && t.realized_pnl !== null ? yen(t.realized_pnl) : "—"}
            </div>
            <div className="tradelog-note">{t.note ?? "—"}</div>
          </div>
        );
      })}
    </div>
  );
};
