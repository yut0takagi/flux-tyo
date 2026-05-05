export interface Holding {
  ticker: string;
  quantity: number;
  avg_cost: number;
  current_price: number;
  market_value: number;
  cost_basis: number;
  unrealized_pnl: number;
  unrealized_pct: number | null;
  price_error: string | null;
}

export interface Portfolio {
  cash: number;
  initial_capital: number;
  positions_value: number;
  total_value: number;
  total_pnl: number;
  total_pnl_pct: number | null;
  holdings: Holding[];
  created_at: string;
}

export interface EquityPoint {
  ts: string;
  total_value: number;
  cash: number;
  positions_value: number;
}

export interface Performance {
  initial_capital: number;
  total_value: number;
  total_pnl: number;
  total_pnl_pct: number | null;
  equity_curve: EquityPoint[];
}

export interface Transaction {
  id: number;
  ts: string;
  ticker: string;
  side: "BUY" | "SELL";
  quantity: number;
  price: number;
  total: number;
  realized_pnl: number | null;
  note: string | null;
}

export interface PriceTick {
  ticker: string;
  price: number;
  previous_close: number | null;
  change: number | null;
  change_pct: number | null;
}

export interface Quote extends PriceTick {
  name: string | null;
  currency: string | null;
  exchange: string | null;
  sector: string | null;
  industry: string | null;
  market_cap: number | null;
  volume: number | null;
  avg_volume: number | null;
  trailing_pe: number | null;
  forward_pe: number | null;
  price_to_book: number | null;
  dividend_yield: number | null;
  fifty_two_week_high: number | null;
  fifty_two_week_low: number | null;
  summary: string | null;
}

export interface NewsItem {
  title: string;
  publisher: string | null;
  link: string;
  published: string | null;
  summary: string | null;
}

export interface Bar {
  date: string;
  open: number | null;
  high: number | null;
  low: number | null;
  close: number | null;
  volume: number | null;
}

export interface History {
  ticker: string;
  days: number;
  bars: Bar[];
}

export interface TradeResult {
  id: number;
  ts: string;
  side: "BUY" | "SELL";
  ticker: string;
  quantity: number;
  price: number;
  total: number;
  realized_pnl?: number;
  note: string | null;
}
