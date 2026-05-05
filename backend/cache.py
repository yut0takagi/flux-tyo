"""Persistent yfinance response cache backed by SQLite.

All yfinance calls go through `cached(key, ttl_sec, fetcher)`.

- On cache hit (within TTL): return the JSON-decoded payload.
- On cache miss / expiry: run fetcher(), store result, return it.
- On fetcher failure (e.g. yfinance rate limit): if a stale entry exists,
  return it; otherwise re-raise. This keeps the dashboard alive when
  upstream is throttling.

The cache table is created in `backend.db.init_db`.
"""
import json
import time
from typing import Any, Callable, TypeVar

from .db import get_conn

T = TypeVar("T")


def init_cache_schema() -> None:
    """Create the cache table. Idempotent. Called from db.init_db."""
    with get_conn() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS yf_cache (
                cache_key  TEXT PRIMARY KEY,
                payload    TEXT NOT NULL,
                fetched_at INTEGER NOT NULL,
                expires_at INTEGER NOT NULL
            )
            """
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_yf_cache_expires ON yf_cache(expires_at)"
        )
        # Drop entries older than 7 days so the DB doesn't grow forever.
        cutoff = int(time.time()) - 7 * 86400
        conn.execute("DELETE FROM yf_cache WHERE fetched_at < ?", (cutoff,))


def cached(key: str, ttl_sec: int, fetcher: Callable[[], T]) -> T:
    """Return cached value if fresh, else fetch + store + return."""
    now = int(time.time())
    with get_conn() as conn:
        row = conn.execute(
            "SELECT payload, expires_at FROM yf_cache WHERE cache_key = ?",
            (key,),
        ).fetchone()

    if row and row["expires_at"] > now:
        return json.loads(row["payload"])

    try:
        value = fetcher()
    except Exception:
        # Upstream failed. Fall back to stale data if we have any.
        if row is not None:
            return json.loads(row["payload"])
        raise

    try:
        payload = json.dumps(value, ensure_ascii=False, default=str)
    except (TypeError, ValueError):
        # Non-serializable result — return without caching.
        return value

    with get_conn() as conn:
        conn.execute(
            "INSERT OR REPLACE INTO yf_cache (cache_key, payload, fetched_at, expires_at) "
            "VALUES (?, ?, ?, ?)",
            (key, payload, now, now + ttl_sec),
        )
    return value


def cache_stats() -> dict[str, Any]:
    """For debugging: count rows + earliest/latest fetched_at."""
    with get_conn() as conn:
        row = conn.execute(
            "SELECT COUNT(*) AS n, MIN(fetched_at) AS oldest, MAX(fetched_at) AS newest FROM yf_cache"
        ).fetchone()
    return {
        "count": row["n"],
        "oldest_fetched_at": row["oldest"],
        "newest_fetched_at": row["newest"],
    }


def cache_clear() -> int:
    """Wipe all cached entries. Returns rows deleted."""
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM yf_cache")
        return cur.rowcount
