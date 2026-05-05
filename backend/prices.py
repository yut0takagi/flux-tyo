"""Price / quote / history fetchers, all backed by SQLite cache.

Each yfinance call is wrapped with `cache.cached(...)`. On rate-limit
(or any fetch error) the cache helper falls back to the previously stored
value, so the dashboard keeps working through transient outages.
"""
from typing import Any

import yfinance as yf

from .cache import cached

# Cache TTLs (seconds). Tuned to keep yfinance traffic low while keeping
# the dashboard reasonably live during JP trading hours.
_PRICE_TTL = 120          # 2 min — enough freshness during market
_PREV_CLOSE_TTL = 3600    # 1 h — only changes once a day at close
_INFO_TTL = 21_600        # 6 h — fundamentals barely change intraday
_HISTORY_TTL = 3600       # 1 h — daily OHLCV stable enough


class PriceError(Exception):
    pass


def _normalize_ticker(ticker: str) -> str:
    t = ticker.strip().upper()
    if not t:
        raise PriceError("ticker is empty")
    return t


# ---------------------------------------------------------------------------
# Last price
# ---------------------------------------------------------------------------

def _fetch_last_price(t: str) -> float:
    tk = yf.Ticker(t)
    price: float | None = None
    try:
        price = float(tk.fast_info["last_price"])
    except Exception:
        price = None
    if price is None or price <= 0:
        hist = tk.history(period="5d", interval="1d", auto_adjust=False)
        if hist.empty:
            raise PriceError(f"no price data for {t}")
        price = float(hist["Close"].dropna().iloc[-1])
    if price is None or price <= 0:
        raise PriceError(f"invalid price for {t}")
    return price


def get_last_price(ticker: str) -> float:
    t = _normalize_ticker(ticker)
    try:
        return cached(f"price:{t}", _PRICE_TTL, lambda: _fetch_last_price(t))
    except PriceError:
        raise
    except Exception as e:
        raise PriceError(f"failed to fetch price for {t}: {e}") from e


# ---------------------------------------------------------------------------
# Previous close
# ---------------------------------------------------------------------------

def _fetch_prev_close(t: str) -> float | None:
    prev_close: float | None = None
    try:
        prev_close = float(yf.Ticker(t).fast_info.get("previous_close"))
    except Exception:
        prev_close = None
    if not prev_close or prev_close <= 0:
        try:
            hist = yf.Ticker(t).history(period="5d", interval="1d", auto_adjust=False)
            closes = hist["Close"].dropna()
            if len(closes) >= 2:
                prev_close = float(closes.iloc[-2])
        except Exception:
            prev_close = None
    return prev_close


def _get_prev_close(t: str) -> float | None:
    try:
        return cached(f"prev_close:{t}", _PREV_CLOSE_TTL, lambda: _fetch_prev_close(t))
    except Exception:
        return None


# ---------------------------------------------------------------------------
# Composite endpoints
# ---------------------------------------------------------------------------

def get_price_with_change(ticker: str) -> dict[str, Any]:
    t = _normalize_ticker(ticker)
    last = get_last_price(t)
    prev_close = _get_prev_close(t)

    change = None
    change_pct = None
    if prev_close and prev_close > 0:
        change = last - prev_close
        change_pct = (change / prev_close) * 100.0

    return {
        "ticker": t,
        "price": last,
        "previous_close": prev_close,
        "change": change,
        "change_pct": change_pct,
    }


def _fetch_info(t: str) -> dict[str, Any]:
    try:
        return yf.Ticker(t).info or {}
    except Exception:
        return {}


def get_quote(ticker: str) -> dict[str, Any]:
    t = _normalize_ticker(ticker)
    base = get_price_with_change(t)
    info = cached(f"info:{t}", _INFO_TTL, lambda: _fetch_info(t))

    def _g(key: str) -> Any:
        v = info.get(key)
        return v if v not in ("", None) else None

    return {
        **base,
        "name": _g("longName") or _g("shortName"),
        "currency": _g("currency"),
        "exchange": _g("exchange"),
        "sector": _g("sector"),
        "industry": _g("industry"),
        "market_cap": _g("marketCap"),
        "volume": _g("volume") or _g("regularMarketVolume"),
        "avg_volume": _g("averageVolume"),
        "trailing_pe": _g("trailingPE"),
        "forward_pe": _g("forwardPE"),
        "price_to_book": _g("priceToBook"),
        "dividend_yield": _g("dividendYield"),
        "fifty_two_week_high": _g("fiftyTwoWeekHigh"),
        "fifty_two_week_low": _g("fiftyTwoWeekLow"),
        "summary": _g("longBusinessSummary"),
    }


# ---------------------------------------------------------------------------
# History (daily OHLCV)
# ---------------------------------------------------------------------------

def _fetch_history(t: str, days: int) -> list[dict[str, Any]]:
    period = f"{days}d" if days <= 60 else "1y" if days <= 365 else "5y"
    try:
        hist = yf.Ticker(t).history(period=period, interval="1d", auto_adjust=False)
    except Exception as e:
        raise PriceError(f"failed to fetch history for {t}: {e}") from e
    if hist.empty:
        return []
    hist = hist.tail(days)
    out: list[dict[str, Any]] = []
    for ts, row in hist.iterrows():
        out.append(
            {
                "date": ts.strftime("%Y-%m-%d"),
                "open": float(row["Open"]) if row["Open"] == row["Open"] else None,
                "high": float(row["High"]) if row["High"] == row["High"] else None,
                "low": float(row["Low"]) if row["Low"] == row["Low"] else None,
                "close": float(row["Close"]) if row["Close"] == row["Close"] else None,
                "volume": int(row["Volume"]) if row["Volume"] == row["Volume"] else None,
            }
        )
    return out


def get_history(ticker: str, days: int = 30) -> list[dict[str, Any]]:
    t = _normalize_ticker(ticker)
    days = max(1, min(int(days), 365 * 5))
    return cached(f"history:{t}:{days}", _HISTORY_TTL, lambda: _fetch_history(t, days))
