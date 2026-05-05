import { useEffect, useState } from "react";
import { TAPE_UNIVERSE, api } from "../api";
import type { PriceTick } from "../types";
import { dirClass, pct } from "../utils/format";

const REFRESH_MS = 60_000;

export const MarketTape = ({ onPick }: { onPick: (ticker: string) => void }) => {
  const [ticks, setTicks] = useState<Record<string, PriceTick>>({});

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const results = await Promise.allSettled(
        TAPE_UNIVERSE.map((u) => api.price(u.ticker))
      );
      if (cancelled) return;
      const map: Record<string, PriceTick> = {};
      results.forEach((r, i) => {
        if (r.status === "fulfilled") {
          map[TAPE_UNIVERSE[i].ticker] = r.value;
        }
      });
      setTicks(map);
    };
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  const items = TAPE_UNIVERSE.map((u) => ({ ...u, tick: ticks[u.ticker] }));
  // duplicate for seamless loop
  const stream = [...items, ...items];

  return (
    <div className="tape">
      <div className="tape-label">// LIVE TAPE</div>
      <div className="tape-track">
        <div className="tape-stream">
          {stream.map((it, i) => {
            const t = it.tick;
            const cls = dirClass(t?.change ?? 0);
            return (
              <button
                key={`${it.ticker}-${i}`}
                className={`tape-item ${cls}`}
                onClick={() => onPick(it.ticker)}
                title={`${it.name} を選択`}
              >
                <span className="tape-tk">{it.ticker.replace(".T", "")}</span>
                <span className="tape-name">{it.name}</span>
                <span className="tape-px">
                  {t ? `¥${t.price.toLocaleString("ja-JP", { maximumFractionDigits: 1 })}` : "—"}
                </span>
                <span className={`tape-chg ${cls}`}>{t ? pct(t.change_pct) : ""}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
