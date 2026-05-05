from datetime import date, datetime, time
from zoneinfo import ZoneInfo

import jpholiday

from .trading import TradeError

JST = ZoneInfo("Asia/Tokyo")

MORNING_OPEN = time(9, 0)
MORNING_CLOSE = time(11, 30)
AFTERNOON_OPEN = time(12, 30)
AFTERNOON_CLOSE = time(15, 30)


class MarketClosedError(TradeError):
    pass


def is_tse_holiday(d: date) -> bool:
    if d.weekday() >= 5:
        return True
    if jpholiday.is_holiday(d):
        return True
    if (d.month, d.day) in {(12, 31), (1, 2), (1, 3)}:
        return True
    return False


def market_status(now: datetime | None = None) -> tuple[bool, str]:
    now_jst = (now or datetime.now(JST)).astimezone(JST)
    d = now_jst.date()
    t = now_jst.time()

    if d.weekday() >= 5:
        return False, f"東証休場 ({d:%Y-%m-%d} {'土' if d.weekday()==5 else '日'}曜日)"

    holiday_name = jpholiday.is_holiday_name(d)
    if holiday_name:
        return False, f"東証休場 ({d:%Y-%m-%d} {holiday_name})"

    if (d.month, d.day) in {(12, 31), (1, 2), (1, 3)}:
        return False, f"東証年末年始休業 ({d:%Y-%m-%d})"

    if MORNING_OPEN <= t <= MORNING_CLOSE:
        return True, "前場"
    if AFTERNOON_OPEN <= t <= AFTERNOON_CLOSE:
        return True, "後場"

    if t < MORNING_OPEN:
        return False, f"立会時間外 ({t:%H:%M} JST、前場開始 09:00 まで待機)"
    if MORNING_CLOSE < t < AFTERNOON_OPEN:
        return False, f"昼休み ({t:%H:%M} JST、後場開始 12:30 まで待機)"
    return False, f"立会終了後 ({t:%H:%M} JST、本日の取引は終了)"


def ensure_market_open(now: datetime | None = None) -> None:
    is_open, reason = market_status(now)
    if not is_open:
        raise MarketClosedError(f"market closed: {reason}")
