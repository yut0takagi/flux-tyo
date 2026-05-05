import { useEffect, useState } from "react";
import { api } from "../api";
import type { NewsItem } from "../types";

interface Props { ticker: string; }

const REFRESH_MS = 60_000;

const formatTime = (iso: string | null): string => {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const diffH = (Date.now() - d.getTime()) / 3_600_000;
  if (diffH < 1) return `${Math.max(1, Math.floor(diffH * 60))}m`;
  if (diffH < 24) return `${Math.floor(diffH)}h`;
  return d.toLocaleDateString("ja-JP", { month: "2-digit", day: "2-digit" });
};

export const NewsPanel = ({ ticker }: Props) => {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ticker) { setItems([]); return; }
    let cancelled = false;
    setLoading(true);
    setError(null);
    const load = () =>
      api.news(ticker, 8)
        .then((r) => { if (!cancelled) setItems(r.items); })
        .catch((e) => { if (!cancelled) setError((e as Error).message); })
        .finally(() => { if (!cancelled) setLoading(false); });
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => { cancelled = true; clearInterval(id); };
  }, [ticker]);

  if (!ticker) {
    return <div className="empty-state"><span>// NO TICKER SELECTED</span></div>;
  }

  if (loading && items.length === 0) {
    return <div className="empty-state"><span>// FETCHING NEWS…</span></div>;
  }

  if (error) {
    return <div className="empty-state"><span style={{ color: "var(--up)" }}>// ERROR · {error}</span></div>;
  }

  if (items.length === 0) {
    return <div className="empty-state"><span>// NO NEWS</span></div>;
  }

  return (
    <div className="news-list">
      {items.map((n, i) => (
        <a key={i} href={n.link} target="_blank" rel="noopener noreferrer" className="news-item">
          <div className="news-meta">
            <span className="news-time">{formatTime(n.published)}</span>
            {n.publisher && <span className="news-publisher">// {n.publisher}</span>}
          </div>
          <div className="news-title">{n.title}</div>
        </a>
      ))}
    </div>
  );
};
