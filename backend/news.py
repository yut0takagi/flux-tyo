from datetime import datetime, timezone
from typing import Any

import yfinance as yf

from .cache import cached

_NEWS_TTL = 1800  # 30 min


def _fetch_news(t: str, limit: int) -> list[dict[str, Any]]:
    try:
        items = yf.Ticker(t).news or []
    except Exception:
        items = []

    out: list[dict[str, Any]] = []
    for raw in items[: max(1, min(limit, 50))]:
        # yfinance now returns {"id":..., "content": {...}}; older versions return flat dict.
        content = raw.get("content") if isinstance(raw, dict) else None
        src = content if isinstance(content, dict) else raw if isinstance(raw, dict) else {}

        title = src.get("title") or src.get("contentTitle")
        publisher = (
            (src.get("provider") or {}).get("displayName")
            if isinstance(src.get("provider"), dict)
            else src.get("publisher")
        )
        link = None
        if isinstance(src.get("canonicalUrl"), dict):
            link = src["canonicalUrl"].get("url")
        link = link or src.get("link") or src.get("url")

        ts_raw = src.get("pubDate") or src.get("providerPublishTime")
        published: str | None = None
        if isinstance(ts_raw, (int, float)):
            published = datetime.fromtimestamp(ts_raw, tz=timezone.utc).isoformat()
        elif isinstance(ts_raw, str):
            published = ts_raw

        if not title or not link:
            continue
        out.append(
            {
                "title": title,
                "publisher": publisher,
                "link": link,
                "published": published,
                "summary": src.get("summary"),
            }
        )
    return out


def get_news(ticker: str, limit: int = 10) -> list[dict[str, Any]]:
    t = ticker.strip().upper()
    if not t:
        return []
    limit = max(1, min(limit, 50))
    return cached(f"news:{t}:{limit}", _NEWS_TTL, lambda: _fetch_news(t, limit))
