import { useEffect, useMemo, useState } from "react";
import { CATEGORY_LABELS, DEFAULT_UNIVERSE, api } from "../api";
import type { Category } from "../api";
import type { PriceTick } from "../types";
import { dirClass, pct } from "../utils/format";

const REFRESH_MS = 75_000;
type Filter = Category | "ALL";

interface Props {
  selected: string;
  onSelect: (ticker: string) => void;
}

const FILTERS: { key: Filter; label: string }[] = [
  { key: "ALL", label: "全" },
  { key: "CORE", label: "大型" },
  { key: "TECH", label: "半導" },
  { key: "GROWTH", label: "新興" },
  { key: "ENT", label: "娯楽" },
  { key: "VALUE", label: "配当" },
  { key: "CONSUMER", label: "消費" },
  { key: "PHARMA", label: "医薬" },
  { key: "AUTO", label: "自動" },
  { key: "INDUSTRIAL", label: "重建" },
  { key: "TRANSPORT", label: "運輸" },
  { key: "REIT", label: "不動" },
  { key: "ETF", label: "ETF" },
];

export const Watchlist = ({ selected, onSelect }: Props) => {
  const [ticks, setTicks] = useState<Record<string, PriceTick>>({});
  const [filter, setFilter] = useState<Filter>("ALL");

  useEffect(() => {
    let cancelled = false;
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const load = async () => {
      // Stagger in batches of 8 with 250ms gap so yfinance doesn't rate-limit.
      // Backend has 90s price cache, so subsequent passes mostly hit cache.
      const tickers = DEFAULT_UNIVERSE.map((u) => u.ticker);
      for (let i = 0; i < tickers.length; i += 8) {
        if (cancelled) return;
        const slice = tickers.slice(i, i + 8);
        const results = await Promise.allSettled(slice.map((t) => api.price(t)));
        if (cancelled) return;
        const partial: Record<string, PriceTick> = {};
        results.forEach((r, j) => {
          if (r.status === "fulfilled") partial[slice[j]] = r.value;
        });
        setTicks((prev) => ({ ...prev, ...partial }));
        if (i + 8 < tickers.length) await sleep(250);
      }
    };
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  const visible = useMemo(() => {
    if (filter === "ALL") return DEFAULT_UNIVERSE;
    return DEFAULT_UNIVERSE.filter((u) => u.category === filter);
  }, [filter]);

  return (
    <>
      <div className="cat-chips">
        {FILTERS.map((f) => {
          const count =
            f.key === "ALL"
              ? DEFAULT_UNIVERSE.length
              : DEFAULT_UNIVERSE.filter((u) => u.category === f.key).length;
          return (
            <button
              key={f.key}
              className={`cat-chip ${filter === f.key ? "active" : ""}`}
              onClick={() => setFilter(f.key)}
              title={f.key === "ALL" ? "全銘柄" : CATEGORY_LABELS[f.key]}
            >
              {f.label}
              <span className="cat-count">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="watchlist">
        {visible.map((u) => {
          const t = ticks[u.ticker];
          const cls = dirClass(t?.change ?? 0);
          const isSel = selected === u.ticker;
          return (
            <button
              key={u.ticker}
              className={`watch-row ${isSel ? "selected" : ""}`}
              onClick={() => onSelect(u.ticker)}
            >
              <div className="watch-left">
                <div className="watch-tk">
                  {u.ticker.replace(".T", "")}
                  <span className="watch-cat">{CATEGORY_LABELS[u.category]}</span>
                </div>
                <div className="watch-name">{u.name}</div>
              </div>
              <div className="watch-right">
                <div className={`watch-px ${cls}`}>
                  {t ? `¥${t.price.toLocaleString("ja-JP", { maximumFractionDigits: 1 })}` : "—"}
                </div>
                <div className={`watch-chg ${cls}`}>
                  {t ? pct(t.change_pct) : ""}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </>
  );
};
