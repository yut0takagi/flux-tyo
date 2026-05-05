export const yen = (n: number | null | undefined): string => {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  const sign = n < 0 ? "-" : "";
  return `${sign}¥${Math.abs(Math.round(n)).toLocaleString("ja-JP")}`;
};

export const yenPrec = (n: number | null | undefined, fractionDigits = 2): string => {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return `¥${n.toLocaleString("ja-JP", { maximumFractionDigits: fractionDigits })}`;
};

export const pct = (n: number | null | undefined, decimals = 2): string => {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  const sign = n >= 0 ? "+" : "";
  return `${sign}${n.toFixed(decimals)}%`;
};

// Japanese convention: red = up, cyan-green = down
export const dirClass = (n: number | null | undefined): string => {
  if (n === null || n === undefined) return "";
  if (n > 0) return "up";
  if (n < 0) return "down";
  return "neutral";
};

export const compactYen = (n: number): string => {
  if (n >= 1e8) return `¥${(n / 1e8).toFixed(2)}億`;
  if (n >= 1e4) return `¥${(n / 1e4).toFixed(0)}万`;
  return `¥${Math.round(n).toLocaleString("ja-JP")}`;
};

export const formatTime = (iso: string): string =>
  new Date(iso).toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });

export const formatDateTime = (iso: string): string =>
  new Date(iso).toLocaleString("ja-JP", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
