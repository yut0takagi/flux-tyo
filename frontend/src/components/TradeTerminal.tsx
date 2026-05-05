import { useEffect, useState } from "react";
import { api } from "../api";
import type { Quote } from "../types";
import { dirClass, pct, yen, yenPrec } from "../utils/format";

interface Props {
  ticker: string;
  setTicker: (t: string) => void;
  cash: number;
  heldQty: number;
  onTraded: () => void;
}

export const TradeTerminal = ({ ticker, setTicker, cash, heldQty, onTraded }: Props) => {
  const [qty, setQty] = useState<number>(100);
  const [note, setNote] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(false);
  const [busy, setBusy] = useState<"BUY" | "SELL" | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    if (!ticker) { setQuote(null); return; }
    let cancelled = false;
    setLoadingQuote(true);
    api.quote(ticker)
      .then((q) => { if (!cancelled) setQuote(q); })
      .catch(() => { if (!cancelled) setQuote(null); })
      .finally(() => { if (!cancelled) setLoadingQuote(false); });
    return () => { cancelled = true; };
  }, [ticker]);

  const price = quote?.price ?? 0;
  const notional = price * qty;
  const insufficientCash = notional > cash;
  const insufficientShares = qty > heldQty;

  const submit = async (side: "BUY" | "SELL") => {
    if (!ticker || qty <= 0 || busy) return;
    setBusy(side);
    setMsg(null);
    try {
      const fn = side === "BUY" ? api.buy : api.sell;
      const r = await fn({ ticker, quantity: qty, note: note || undefined });
      const px = yenPrec(r.price);
      setMsg({
        kind: "ok",
        text: `${side} ${r.ticker} ${r.quantity}株 @ ${px} = ${yen(r.total)}`,
      });
      setNote("");
      onTraded();
    } catch (e) {
      setMsg({ kind: "err", text: (e as Error).message });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="terminal">
      <div className="term-row">
        <label className="term-label">TICKER</label>
        <input
          className="term-input ticker-input"
          value={ticker}
          onChange={(e) => setTicker(e.target.value.toUpperCase())}
          placeholder="例: 7203.T"
          spellCheck={false}
        />
      </div>

      <div className="term-quote">
        {loadingQuote && <div className="term-quote-loading">// FETCHING QUOTE…</div>}
        {!loadingQuote && quote && (
          <>
            <div className="term-q-name">{quote.name ?? quote.ticker}</div>
            <div className="term-q-px-row">
              <span className="term-q-px">{yenPrec(quote.price)}</span>
              <span className={`term-q-chg ${dirClass(quote.change ?? 0)}`}>
                {quote.change !== null ? `${quote.change >= 0 ? "+" : ""}${quote.change.toFixed(1)}` : "—"}{" "}
                {pct(quote.change_pct)}
              </span>
            </div>
            <div className="term-q-meta">
              <span>PER {quote.trailing_pe ? quote.trailing_pe.toFixed(1) : "—"}</span>
              <span>PBR {quote.price_to_book ? quote.price_to_book.toFixed(2) : "—"}</span>
              <span>VOL {quote.volume ? (quote.volume / 1e6).toFixed(1) + "M" : "—"}</span>
            </div>
          </>
        )}
        {!loadingQuote && !quote && ticker && (
          <div className="term-quote-loading err">// QUOTE UNAVAILABLE</div>
        )}
      </div>

      <div className="term-row">
        <label className="term-label">QTY</label>
        <input
          className="term-input"
          type="number"
          min={1}
          step={100}
          value={qty}
          onChange={(e) => setQty(Math.max(1, parseInt(e.target.value || "0", 10) || 0))}
        />
        <div className="term-qty-presets">
          {[100, 500, 1000].map((n) => (
            <button key={n} className="qty-preset" onClick={() => setQty(n)}>
              {n}
            </button>
          ))}
        </div>
      </div>

      <div className="term-row">
        <label className="term-label">NOTE</label>
        <input
          className="term-input"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="判断理由 (任意)"
        />
      </div>

      <div className="term-summary">
        <div>
          <span className="term-sum-lbl">概算約定代金</span>
          <span className="term-sum-val">{yen(notional)}</span>
        </div>
        <div>
          <span className="term-sum-lbl">残現金</span>
          <span className="term-sum-val">{yen(cash)}</span>
        </div>
        <div>
          <span className="term-sum-lbl">保有株数</span>
          <span className="term-sum-val">{heldQty.toLocaleString()}</span>
        </div>
      </div>

      <div className="term-actions">
        <button
          className="term-btn buy"
          disabled={!quote || busy !== null || insufficientCash || qty <= 0}
          onClick={() => submit("BUY")}
        >
          {busy === "BUY" ? "// EXECUTING…" : "▲ BUY"}
        </button>
        <button
          className="term-btn sell"
          disabled={!quote || busy !== null || insufficientShares || qty <= 0}
          onClick={() => submit("SELL")}
        >
          {busy === "SELL" ? "// EXECUTING…" : "▼ SELL"}
        </button>
      </div>

      {msg && (
        <div className={`term-msg ${msg.kind}`}>
          {msg.kind === "ok" ? "✓ FILLED · " : "✗ REJECT · "}{msg.text}
        </div>
      )}
    </div>
  );
};
