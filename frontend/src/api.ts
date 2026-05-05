import type { History, NewsItem, Performance, Portfolio, PriceTick, Quote, TradeResult, Transaction } from "./types";

async function jsonFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body.detail || JSON.stringify(body);
    } catch {
      detail = (await res.text()) || res.statusText;
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export interface TradeRequest {
  ticker: string;
  quantity: number;
  note?: string;
}

export const api = {
  portfolio: () => jsonFetch<Portfolio>("/api/portfolio"),
  performance: () => jsonFetch<Performance>("/api/performance"),
  transactions: (limit = 100) =>
    jsonFetch<{ items: Transaction[] }>(`/api/transactions?limit=${limit}`),
  reset: () => jsonFetch<{ ok: boolean }>("/api/reset", { method: "POST" }),

  price: (ticker: string) =>
    jsonFetch<PriceTick>(`/api/price/${encodeURIComponent(ticker)}`),
  quote: (ticker: string) =>
    jsonFetch<Quote>(`/api/quote/${encodeURIComponent(ticker)}`),
  news: (ticker: string, limit = 8) =>
    jsonFetch<{ items: NewsItem[] }>(
      `/api/news/${encodeURIComponent(ticker)}?limit=${limit}`
    ),
  history: (ticker: string, days = 60) =>
    jsonFetch<History>(`/api/history/${encodeURIComponent(ticker)}?days=${days}`),

  buy: (req: TradeRequest) =>
    jsonFetch<TradeResult>("/api/buy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    }),
  sell: (req: TradeRequest) =>
    jsonFetch<TradeResult>("/api/sell", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    }),
};

// Curated JP universe across size / sector / style buckets.
export type Category =
  | "CORE"
  | "TECH"
  | "GROWTH"
  | "ENT"
  | "VALUE"
  | "CONSUMER"
  | "PHARMA"
  | "AUTO"
  | "INDUSTRIAL"
  | "TRANSPORT"
  | "REIT"
  | "ETF";

export interface UniverseEntry {
  ticker: string;
  name: string;
  category: Category;
}

export const CATEGORY_LABELS: Record<Category, string> = {
  CORE: "大型主要",
  TECH: "半導体・電機",
  GROWTH: "新興グロース",
  ENT: "ゲーム娯楽",
  VALUE: "商社・金融",
  CONSUMER: "消費・小売",
  PHARMA: "医薬・バイオ",
  AUTO: "自動車・部品",
  INDUSTRIAL: "重工・建設",
  TRANSPORT: "鉄道・運輸",
  REIT: "不動産",
  ETF: "ETF",
};

export const DEFAULT_UNIVERSE: UniverseEntry[] = [
  // ── CORE 大型主要 ───────────────────────────────
  { ticker: "7203.T", name: "トヨタ自動車", category: "CORE" },
  { ticker: "6758.T", name: "ソニーグループ", category: "CORE" },
  { ticker: "9984.T", name: "ソフトバンクG", category: "CORE" },
  { ticker: "8306.T", name: "三菱UFJ FG", category: "CORE" },
  { ticker: "6861.T", name: "キーエンス", category: "CORE" },
  { ticker: "7974.T", name: "任天堂", category: "CORE" },
  { ticker: "9432.T", name: "NTT", category: "CORE" },
  { ticker: "9433.T", name: "KDDI", category: "CORE" },
  { ticker: "9983.T", name: "ファストリ (ユニクロ)", category: "CORE" },
  { ticker: "6098.T", name: "リクルートHD", category: "CORE" },
  { ticker: "6501.T", name: "日立製作所", category: "CORE" },
  { ticker: "4063.T", name: "信越化学", category: "CORE" },

  // ── TECH 半導体・電機・電子部品 ─────────────────
  { ticker: "8035.T", name: "東京エレクトロン", category: "TECH" },
  { ticker: "6920.T", name: "レーザーテック", category: "TECH" },
  { ticker: "6857.T", name: "アドバンテスト", category: "TECH" },
  { ticker: "6146.T", name: "ディスコ", category: "TECH" },
  { ticker: "7735.T", name: "スクリーンHD", category: "TECH" },
  { ticker: "6963.T", name: "ローム", category: "TECH" },
  { ticker: "6981.T", name: "村田製作所", category: "TECH" },
  { ticker: "6594.T", name: "ニデック (旧日電産)", category: "TECH" },
  { ticker: "6701.T", name: "NEC", category: "TECH" },
  { ticker: "6702.T", name: "富士通", category: "TECH" },
  { ticker: "6532.T", name: "ベイカレント", category: "TECH" },
  { ticker: "6645.T", name: "オムロン", category: "TECH" },
  { ticker: "6841.T", name: "横河電機", category: "TECH" },
  { ticker: "7751.T", name: "キヤノン", category: "TECH" },
  { ticker: "6753.T", name: "シャープ", category: "TECH" },
  { ticker: "6770.T", name: "アルプスアルパイン", category: "TECH" },
  { ticker: "7752.T", name: "リコー", category: "TECH" },
  { ticker: "6504.T", name: "富士電機", category: "TECH" },

  // ── GROWTH 新興・SaaS ───────────────────────────
  { ticker: "4385.T", name: "メルカリ", category: "GROWTH" },
  { ticker: "4194.T", name: "ビジョナル", category: "GROWTH" },
  { ticker: "4478.T", name: "freee", category: "GROWTH" },
  { ticker: "4475.T", name: "HENNGE", category: "GROWTH" },
  { ticker: "4477.T", name: "BASE", category: "GROWTH" },
  { ticker: "4751.T", name: "サイバーエージェント", category: "GROWTH" },
  { ticker: "4324.T", name: "電通グループ", category: "GROWTH" },
  { ticker: "3659.T", name: "ネクソン", category: "GROWTH" },
  { ticker: "3923.T", name: "ラクス", category: "GROWTH" },
  { ticker: "4480.T", name: "メドレー", category: "GROWTH" },
  { ticker: "4307.T", name: "野村総研", category: "GROWTH" },
  { ticker: "3769.T", name: "GMO ペイメント", category: "GROWTH" },

  // ── ENT ゲーム・エンタメ ─────────────────────────
  { ticker: "9697.T", name: "カプコン", category: "ENT" },
  { ticker: "9684.T", name: "スクウェア・エニックス", category: "ENT" },
  { ticker: "9468.T", name: "KADOKAWA", category: "ENT" },
  { ticker: "9766.T", name: "コナミG", category: "ENT" },
  { ticker: "7832.T", name: "バンダイナムコ", category: "ENT" },
  { ticker: "9602.T", name: "東宝", category: "ENT" },
  { ticker: "4661.T", name: "オリエンタルランド", category: "ENT" },
  { ticker: "9783.T", name: "ベネッセHD", category: "ENT" },
  { ticker: "9404.T", name: "日テレHD", category: "ENT" },
  { ticker: "9412.T", name: "スカパーJSAT", category: "ENT" },

  // ── VALUE 商社・金融・エネルギー (高配当) ─────────
  { ticker: "8316.T", name: "三井住友FG", category: "VALUE" },
  { ticker: "8411.T", name: "みずほFG", category: "VALUE" },
  { ticker: "8058.T", name: "三菱商事", category: "VALUE" },
  { ticker: "8001.T", name: "伊藤忠商事", category: "VALUE" },
  { ticker: "8002.T", name: "丸紅", category: "VALUE" },
  { ticker: "8031.T", name: "三井物産", category: "VALUE" },
  { ticker: "8053.T", name: "住友商事", category: "VALUE" },
  { ticker: "5020.T", name: "ENEOS", category: "VALUE" },
  { ticker: "1605.T", name: "INPEX", category: "VALUE" },
  { ticker: "2914.T", name: "JT", category: "VALUE" },
  { ticker: "9434.T", name: "ソフトバンク (子)", category: "VALUE" },
  { ticker: "8593.T", name: "三菱HCキャピタル", category: "VALUE" },
  { ticker: "8332.T", name: "横浜銀行", category: "VALUE" },
  { ticker: "8628.T", name: "松井証券", category: "VALUE" },
  { ticker: "8604.T", name: "野村HD", category: "VALUE" },

  // ── CONSUMER 消費・食品・小売 ─────────────────────
  { ticker: "8267.T", name: "イオン", category: "CONSUMER" },
  { ticker: "3382.T", name: "セブン&アイ", category: "CONSUMER" },
  { ticker: "4452.T", name: "花王", category: "CONSUMER" },
  { ticker: "4901.T", name: "富士フイルム", category: "CONSUMER" },
  { ticker: "7741.T", name: "HOYA", category: "CONSUMER" },
  { ticker: "2502.T", name: "アサヒグループHD", category: "CONSUMER" },
  { ticker: "2503.T", name: "キリンHD", category: "CONSUMER" },
  { ticker: "2802.T", name: "味の素", category: "CONSUMER" },
  { ticker: "2897.T", name: "日清食品HD", category: "CONSUMER" },
  { ticker: "4911.T", name: "資生堂", category: "CONSUMER" },
  { ticker: "4912.T", name: "ライオン", category: "CONSUMER" },
  { ticker: "8113.T", name: "ユニ・チャーム", category: "CONSUMER" },
  { ticker: "9843.T", name: "ニトリHD", category: "CONSUMER" },
  { ticker: "8233.T", name: "高島屋", category: "CONSUMER" },
  { ticker: "9831.T", name: "ヤマダHD", category: "CONSUMER" },

  // ── PHARMA 医薬・バイオ ──────────────────────────
  { ticker: "4502.T", name: "武田薬品", category: "PHARMA" },
  { ticker: "4519.T", name: "中外製薬", category: "PHARMA" },
  { ticker: "4523.T", name: "エーザイ", category: "PHARMA" },
  { ticker: "4528.T", name: "小野薬品", category: "PHARMA" },
  { ticker: "4578.T", name: "大塚HD", category: "PHARMA" },
  { ticker: "4565.T", name: "そーせいG", category: "PHARMA" },
  { ticker: "4592.T", name: "サンバイオ", category: "PHARMA" },
  { ticker: "4587.T", name: "ペプチドリーム", category: "PHARMA" },

  // ── AUTO 自動車・部品 ────────────────────────────
  { ticker: "7267.T", name: "本田技研工業", category: "AUTO" },
  { ticker: "7201.T", name: "日産自動車", category: "AUTO" },
  { ticker: "7269.T", name: "スズキ", category: "AUTO" },
  { ticker: "7270.T", name: "SUBARU", category: "AUTO" },
  { ticker: "7261.T", name: "マツダ", category: "AUTO" },
  { ticker: "7211.T", name: "三菱自動車", category: "AUTO" },
  { ticker: "6902.T", name: "デンソー", category: "AUTO" },
  { ticker: "7259.T", name: "アイシン", category: "AUTO" },
  { ticker: "7282.T", name: "豊田合成", category: "AUTO" },
  { ticker: "5108.T", name: "ブリヂストン", category: "AUTO" },

  // ── INDUSTRIAL 重工・建設・素材 ──────────────────
  { ticker: "7011.T", name: "三菱重工業", category: "INDUSTRIAL" },
  { ticker: "7012.T", name: "川崎重工業", category: "INDUSTRIAL" },
  { ticker: "7013.T", name: "IHI", category: "INDUSTRIAL" },
  { ticker: "5401.T", name: "日本製鉄", category: "INDUSTRIAL" },
  { ticker: "5411.T", name: "JFE HD", category: "INDUSTRIAL" },
  { ticker: "5713.T", name: "住友金属鉱山", category: "INDUSTRIAL" },
  { ticker: "1925.T", name: "大和ハウス工業", category: "INDUSTRIAL" },
  { ticker: "1928.T", name: "積水ハウス", category: "INDUSTRIAL" },
  { ticker: "1812.T", name: "鹿島建設", category: "INDUSTRIAL" },
  { ticker: "1801.T", name: "大成建設", category: "INDUSTRIAL" },
  { ticker: "1802.T", name: "大林組", category: "INDUSTRIAL" },
  { ticker: "4188.T", name: "三菱ケミカルG", category: "INDUSTRIAL" },

  // ── TRANSPORT 鉄道・運輸・物流 ───────────────────
  { ticker: "9020.T", name: "JR東日本", category: "TRANSPORT" },
  { ticker: "9022.T", name: "JR東海", category: "TRANSPORT" },
  { ticker: "9021.T", name: "JR西日本", category: "TRANSPORT" },
  { ticker: "9007.T", name: "小田急電鉄", category: "TRANSPORT" },
  { ticker: "9202.T", name: "ANA HD", category: "TRANSPORT" },
  { ticker: "9201.T", name: "JAL", category: "TRANSPORT" },
  { ticker: "9101.T", name: "日本郵船", category: "TRANSPORT" },
  { ticker: "9104.T", name: "商船三井", category: "TRANSPORT" },
  { ticker: "9107.T", name: "川崎汽船", category: "TRANSPORT" },
  { ticker: "9064.T", name: "ヤマトHD", category: "TRANSPORT" },

  // ── REIT 不動産・REIT ────────────────────────────
  { ticker: "8801.T", name: "三井不動産", category: "REIT" },
  { ticker: "8802.T", name: "三菱地所", category: "REIT" },
  { ticker: "8830.T", name: "住友不動産", category: "REIT" },
  { ticker: "3289.T", name: "東急不動産HD", category: "REIT" },
  { ticker: "8951.T", name: "日本ビルファンド (J-REIT)", category: "REIT" },

  // ── ETF ─────────────────────────────────────────
  { ticker: "1306.T", name: "TOPIX連動 ETF", category: "ETF" },
  { ticker: "1321.T", name: "日経225 ETF", category: "ETF" },
  { ticker: "1570.T", name: "日経レバ ETF (2x)", category: "ETF" },
  { ticker: "1357.T", name: "日経インバース ETF", category: "ETF" },
  { ticker: "1305.T", name: "ダイワ TOPIX ETF", category: "ETF" },
];

// Smaller curated subset for the live tape (mixed across categories).
const TAPE_TICKERS = new Set([
  "7203.T", "6758.T", "9984.T", "9983.T", "7974.T", "8035.T",
  "6920.T", "4385.T", "9697.T", "8058.T", "4661.T", "9101.T",
  "7011.T", "9020.T", "7741.T", "1321.T",
]);
export const TAPE_UNIVERSE: UniverseEntry[] = DEFAULT_UNIVERSE.filter((u) =>
  TAPE_TICKERS.has(u.ticker)
);
