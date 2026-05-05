import { useEffect, useState } from "react";

const Glyph = () => (
  // FLUX sigil — three speed-streaks fading in from left, lead dot in coral
  <svg viewBox="0 0 42 30" fill="none" width="42" height="30">
    <defs>
      <linearGradient id="flux-streak" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#29d4ff" stopOpacity="0" />
        <stop offset="100%" stopColor="#6ef0ff" stopOpacity="1" />
      </linearGradient>
    </defs>
    <line x1="2" y1="8" x2="34" y2="8" stroke="url(#flux-streak)" strokeWidth="2" strokeLinecap="round" />
    <line x1="6" y1="15" x2="30" y2="15" stroke="url(#flux-streak)" strokeWidth="1.7" strokeLinecap="round" opacity="0.7" />
    <line x1="11" y1="22" x2="24" y2="22" stroke="url(#flux-streak)" strokeWidth="1.3" strokeLinecap="round" opacity="0.45" />
    <circle cx="36" cy="8" r="2.2" fill="#ff3a5e">
      <animate attributeName="r" from="2.2" to="3.2" dur="1.4s" repeatCount="indefinite" />
      <animate attributeName="opacity" from="1" to="0.5" dur="1.4s" repeatCount="indefinite" />
    </circle>
  </svg>
);

const Clock = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return <span>{now.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })} JST</span>;
};

interface Props {
  ok: boolean;
  status: string;
  lastUpdate: Date | null;
  onRefresh: () => void;
  onReset: () => void;
}

export const TopBar = ({ ok, status, lastUpdate, onRefresh, onReset }: Props) => {
  const latency = lastUpdate ? Math.max(0, Math.floor((Date.now() - lastUpdate.getTime()) / 1000)) : null;
  return (
    <div className="topbar">
      <div className="topbar-brand">
        <Glyph />
        <div>
          <div className="brand-name-sm">
            FLUX<span className="slash">//</span>TYO
          </div>
          <div className="brand-sub-sm">Tokyo Trading Desk · Claude Edition · v0.2</div>
        </div>
      </div>

      <div className="topbar-pills">
        <span className="pill">
          <span className={`live-dot ${ok ? "" : "err"}`} />
          {ok ? "STREAM" : "OFFLINE"}
        </span>
        <span className="pill"><Clock /></span>
        <span className="pill">LATENCY {latency !== null ? `${latency}s` : "—"}</span>
        <span className="pill mute">{status}</span>
      </div>

      <div className="topbar-actions">
        <button className="btn" onClick={onRefresh}>// REFRESH</button>
        <button className="btn danger" onClick={onReset}>// RESET</button>
      </div>
    </div>
  );
};
