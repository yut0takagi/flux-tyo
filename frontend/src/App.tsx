import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";
import { CandleChart } from "./components/CandleChart";
import { EquityModal } from "./components/EquityModal";
import { HoldingsPanel } from "./components/HoldingsPanel";
import { MarketTape } from "./components/MarketTape";
import { NewsPanel } from "./components/NewsPanel";
import { StatStack } from "./components/StatStack";
import { TopBar } from "./components/TopBar";
import { TradeLog } from "./components/TradeLog";
import { TradeTerminal } from "./components/TradeTerminal";
import { Watchlist } from "./components/Watchlist";
import type { Performance, Portfolio, Transaction } from "./types";

const REFRESH_MS = 4000;

export default function App() {
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [performance, setPerformance] = useState<Performance | null>(null);
  const [tx, setTx] = useState<Transaction[]>([]);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [ok, setOk] = useState<boolean>(true);
  const [status, setStatus] = useState<string>("INITIALIZING");
  const [selectedTicker, setSelectedTicker] = useState<string>("7203.T");
  const [flashId, setFlashId] = useState<number | null>(null);
  const [rightTab, setRightTab] = useState<"positions" | "news">("positions");
  const [showEquity, setShowEquity] = useState(false);
  const lastTxId = useRef<number | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [p, perf, t] = await Promise.all([
        api.portfolio(),
        api.performance(),
        api.transactions(100),
      ]);
      setPortfolio(p);
      setPerformance(perf);
      setTx(t.items);
      const latest = t.items[0];
      if (latest && lastTxId.current !== null && latest.id !== lastTxId.current) {
        setFlashId(latest.id);
        setTimeout(() => setFlashId(null), 1800);
      }
      if (latest) lastTxId.current = latest.id;
      setOk(true);
      setLastUpdate(new Date());
      setStatus("SYNCED");
    } catch (e) {
      setOk(false);
      setStatus(`ERR · ${(e as Error).message.slice(0, 28)}`);
    }
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(id);
  }, [refresh]);

  const handleReset = useCallback(async () => {
    if (!confirm("// RESET SESSION\n初期資金 1,000,000 円に戻し、取引履歴を消去します。")) return;
    try {
      await api.reset();
      lastTxId.current = null;
      await refresh();
    } catch (e) {
      alert("Reset failed: " + (e as Error).message);
    }
  }, [refresh]);

  const heldQty =
    portfolio?.holdings.find((h) => h.ticker === selectedTicker)?.quantity ?? 0;

  return (
    <div className="app cockpit-mode">
      <TopBar
        ok={ok}
        status={status}
        lastUpdate={lastUpdate}
        onRefresh={refresh}
        onReset={handleReset}
      />
      <MarketTape onPick={setSelectedTicker} />

      <div className="cockpit">
        {/* LEFT — stats + watchlist */}
        <aside className="cockpit-col">
          <StatStack
            p={portfolio}
            curve={performance?.equity_curve ?? []}
            onShowEquity={() => setShowEquity(true)}
          />
          <div className="panel flex-panel">
            <div className="panel-head">
              <div className="panel-title">
                <span className="accent">[</span> WATCHLIST <span className="accent">]</span>
              </div>
              <div className="panel-jp">監視</div>
              <div className="h-bar" />
            </div>
            <div className="panel-scroll">
              <Watchlist selected={selectedTicker} onSelect={setSelectedTicker} />
            </div>
          </div>
        </aside>

        {/* CENTER — candle chart + ledger */}
        <main className="cockpit-col">
          <div className="panel flex-panel chart-panel">
            <div className="panel-head">
              <div className="panel-title">
                <span className="accent">[</span> CANDLES · {selectedTicker.replace(".T", "")} <span className="accent">]</span>
              </div>
              <div className="panel-jp">日足ローソク</div>
              <div className="h-bar" />
            </div>
            <div className="panel-fill">
              <CandleChart ticker={selectedTicker} />
            </div>
          </div>
          <div className="panel ledger-panel-compact">
            <div className="panel-head">
              <div className="panel-title">
                <span className="accent">[</span> LEDGER <span className="accent">]</span>
              </div>
              <div className="panel-jp">取引帳</div>
              <div className="h-bar" />
            </div>
            <div className="panel-scroll">
              <TradeLog items={tx} flashId={flashId} />
            </div>
          </div>
        </main>

        {/* RIGHT — order terminal + tabbed (positions/news) */}
        <aside className="cockpit-col">
          <div className="panel">
            <div className="panel-head">
              <div className="panel-title">
                <span className="accent">[</span> ORDER TERMINAL <span className="accent">]</span>
              </div>
              <div className="panel-jp">取引端末</div>
              <div className="h-bar" />
            </div>
            <TradeTerminal
              ticker={selectedTicker}
              setTicker={setSelectedTicker}
              cash={portfolio?.cash ?? 0}
              heldQty={heldQty}
              onTraded={refresh}
            />
          </div>
          <div className="panel flex-panel tabbed-panel">
            <div className="tab-bar">
              <button
                className={`tab-btn ${rightTab === "positions" ? "active" : ""}`}
                onClick={() => setRightTab("positions")}
              >
                POSITIONS · 保有
              </button>
              <button
                className={`tab-btn ${rightTab === "news" ? "active" : ""}`}
                onClick={() => setRightTab("news")}
              >
                NEWS · {selectedTicker.replace(".T", "")}
              </button>
            </div>
            <div className="panel-scroll">
              {rightTab === "positions" ? (
                <HoldingsPanel holdings={portfolio?.holdings ?? []} />
              ) : (
                <NewsPanel ticker={selectedTicker} />
              )}
            </div>
          </div>
        </aside>
      </div>

      {showEquity && (
        <EquityModal
          curve={performance?.equity_curve ?? []}
          initial={performance?.initial_capital ?? 1_000_000}
          current={portfolio?.total_value ?? performance?.total_value ?? 1_000_000}
          onClose={() => setShowEquity(false)}
        />
      )}
    </div>
  );
}
