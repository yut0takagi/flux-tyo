import type { EquityPoint, Portfolio } from "../types";
import { dirClass, pct, yen } from "../utils/format";

interface Props {
  p: Portfolio | null;
  curve: EquityPoint[];
  onShowEquity?: () => void;
}

const Sparkline = ({ curve, initial }: { curve: EquityPoint[]; initial: number }) => {
  if (curve.length < 2) return null;
  const w = 88;
  const h = 28;
  const values = curve.map((c) => c.total_value);
  const min = Math.min(initial, ...values);
  const max = Math.max(initial, ...values);
  const range = Math.max(1, max - min);
  const xStep = w / (values.length - 1);
  const path = values
    .map((v, i) => {
      const x = i * xStep;
      const y = h - ((v - min) / range) * h;
      return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
  const last = values[values.length - 1];
  const isUp = last >= initial;
  const color = isUp ? "#ff3a5e" : "#29ffc6";
  return (
    <svg className="sparkline" viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
      <path d={path} stroke={color} strokeWidth="1.2" fill="none" strokeLinejoin="round" />
      <circle cx={(values.length - 1) * xStep} cy={h - ((last - min) / range) * h} r="1.8" fill={color} />
    </svg>
  );
};

export const StatStack = ({ p, curve, onShowEquity }: Props) => {
  if (!p) {
    return (
      <div className="stat-stack">
        <div className="stat-row"><div className="stat-row-lbl">NET WORTH</div><div className="stat-row-val">—</div></div>
        <div className="stat-row"><div className="stat-row-lbl">CASH</div><div className="stat-row-val">—</div></div>
        <div className="stat-row"><div className="stat-row-lbl">EQUITY</div><div className="stat-row-val">—</div></div>
        <div className="stat-row"><div className="stat-row-lbl">P&amp;L</div><div className="stat-row-val">—</div></div>
      </div>
    );
  }
  const cashPct = p.total_value > 0 ? (p.cash / p.total_value) * 100 : 0;
  const pnlClass = dirClass(p.total_pnl);
  return (
    <div className="stat-stack">
      <button
        type="button"
        className="stat-row primary clickable"
        onClick={onShowEquity}
        title="資産推移グラフを開く"
      >
        <div>
          <div className="stat-row-lbl">NET WORTH · 総資産 <span className="stat-expand">↗ EXPAND</span></div>
          <div className="stat-row-val">{yen(p.total_value)}</div>
          <div className="stat-row-sub">vs INIT {yen(p.initial_capital)}</div>
        </div>
        <Sparkline curve={curve} initial={p.initial_capital} />
      </button>
      <div className="stat-row">
        <div className="stat-row-lbl">CASH · 現金</div>
        <div className="stat-row-val">{yen(p.cash)}</div>
        <div className="stat-row-sub">{cashPct.toFixed(1)}% IDLE</div>
      </div>
      <div className="stat-row">
        <div className="stat-row-lbl">EQUITY · 評価額</div>
        <div className="stat-row-val">{yen(p.positions_value)}</div>
        <div className="stat-row-sub">{p.holdings.length} ASSETS</div>
      </div>
      <div className={`stat-row ${pnlClass}`}>
        <div className="stat-row-lbl">P&amp;L · 損益</div>
        <div className={`stat-row-val ${pnlClass}`}>{yen(p.total_pnl)}</div>
        <div className={`stat-row-sub ${pnlClass}`}>{pct(p.total_pnl_pct)}</div>
      </div>
    </div>
  );
};
