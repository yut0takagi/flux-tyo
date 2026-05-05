import type { Holding } from "../types";
import { dirClass, pct, yen, yenPrec } from "../utils/format";

export const HoldingsPanel = ({ holdings }: { holdings: Holding[] }) => {
  if (!holdings.length) {
    return (
      <div className="empty-state">
        <span>// NO POSITIONS</span>
        <div><span className="dot-line" /></div>
        <span style={{ fontSize: 10, opacity: 0.6 }}>AWAITING FIRST DEPLOYMENT</span>
      </div>
    );
  }
  return (
    <div className="holdings">
      {holdings.map((h) => {
        const pnlClass = dirClass(h.unrealized_pnl);
        return (
          <div key={h.ticker} className="holding">
            <div className="holding-head">
              <div className="holding-ticker">{h.ticker}</div>
              <div className="holding-mv">{yen(h.market_value)}</div>
            </div>
            <div className="holding-meta">
              <span>{h.quantity.toLocaleString()} 株 @ {yenPrec(h.avg_cost)}</span>
              <span>NOW {yenPrec(h.current_price)}</span>
            </div>
            <div className="holding-pnl">
              <span className={pnlClass}>{yen(h.unrealized_pnl)}</span>
              <span className={pnlClass}>{pct(h.unrealized_pct)}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
