import { useState } from "react";
import { useGetCoinDCXOverview } from "@workspace/api-client-react";
import type { FlowComparisonItem } from "@workspace/api-client-react";
import { ArrowUpRight, ArrowDownRight, Minus, RefreshCw, Wifi, GitCompare, TrendingUp, TrendingDown } from "lucide-react";

type FilterMode = "all" | "inflow" | "outflow";

type SignalKey = "strong_buy" | "buy" | "neutral" | "sell" | "strong_sell";

const SIGNAL_CONFIG: Record<SignalKey, { label: string; color: string; bg: string }> = {
  strong_buy: { label: "STRONG BUY", color: "var(--neon-green)", bg: "color-mix(in srgb, var(--neon-green) 15%, transparent)" },
  buy: { label: "BUY", color: "#4ade80", bg: "color-mix(in srgb, #4ade80 12%, transparent)" },
  neutral: { label: "NEUTRAL", color: "var(--muted-foreground)", bg: "color-mix(in srgb, var(--muted-foreground) 10%, transparent)" },
  sell: { label: "SELL", color: "#f87171", bg: "color-mix(in srgb, #f87171 12%, transparent)" },
  strong_sell: { label: "STRONG SELL", color: "var(--neon-red)", bg: "color-mix(in srgb, var(--neon-red) 15%, transparent)" },
};

function FlowBar({ value, max }: { value: number; max: number }) {
  const pct = Math.min(Math.abs(value) / Math.max(max, 1), 1) * 100;
  const color = value >= 0 ? "var(--neon-green)" : "var(--neon-red)";
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 rounded-full bg-border/40 overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${pct}%`, background: color, boxShadow: `0 0 4px ${color}` }}
        />
      </div>
      <span
        className="text-[11px] font-mono font-bold w-14 text-right"
        style={{ color }}
      >
        {value >= 0 ? "+" : ""}{value.toFixed(1)}%
      </span>
    </div>
  );
}

function FlowArrow({ value }: { value: number | null }) {
  if (value == null) return <Minus className="h-3 w-3 text-muted-foreground" />;
  if (value > 0) return <ArrowUpRight className="h-3 w-3" style={{ color: "var(--neon-green)" }} />;
  return <ArrowDownRight className="h-3 w-3" style={{ color: "var(--neon-red)" }} />;
}

function SignalBadge({ signal }: { signal: SignalKey }) {
  const cfg = SIGNAL_CONFIG[signal];
  return (
    <span
      className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded whitespace-nowrap"
      style={{
        color: cfg.color,
        background: cfg.bg,
        border: `1px solid color-mix(in srgb, ${cfg.color} 25%, transparent)`,
        boxShadow: signal.includes("strong") ? `0 0 8px ${cfg.bg}` : undefined,
      }}
    >
      {cfg.label}
    </span>
  );
}

function fmtUsd(v: number | null): string {
  if (v == null) return "—";
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}K`;
  return `$${v.toFixed(0)}`;
}

function TopFlowMover({ items, isInflow }: { items: FlowComparisonItem[]; isInflow: boolean }) {
  const top3 = [...items]
    .sort((a, b) =>
      isInflow
        ? b.coinDcxFlowPct - a.coinDcxFlowPct
        : a.coinDcxFlowPct - b.coinDcxFlowPct
    )
    .slice(0, 3);

  const color = isInflow ? "var(--neon-green)" : "var(--neon-red)";
  const colorFaded = isInflow
    ? "color-mix(in srgb, var(--neon-green) 10%, transparent)"
    : "color-mix(in srgb, var(--neon-red) 10%, transparent)";
  const Icon = isInflow ? TrendingUp : TrendingDown;
  const label = isInflow ? "Highest Inflow" : "Highest Outflow";

  return (
    <div
      className="rounded-xl p-3 flex flex-col gap-2"
      style={{ background: colorFaded, border: `1px solid color-mix(in srgb, ${color} 20%, transparent)` }}
    >
      <div className="flex items-center gap-1.5 mb-1">
        <Icon className="h-3.5 w-3.5" style={{ color }} />
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider" style={{ color }}>
          {label}
        </span>
      </div>
      {top3.map((item, i) => (
        <div key={item.symbol} className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span
              className="text-[8px] font-bold font-mono px-1 rounded"
              style={{ background: colorFaded, color }}
            >
              #{i + 1}
            </span>
            <span className="text-xs font-mono font-semibold text-foreground">{item.symbol}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-muted-foreground">
              CDX: <span style={{ color }}>{item.coinDcxFlowPct >= 0 ? "+" : ""}{item.coinDcxFlowPct.toFixed(1)}%</span>
            </span>
            {item.globalFlowPct != null && (
              <span className="text-[10px] font-mono text-muted-foreground">
                GLB: <span style={{ color: item.globalFlowPct >= 0 ? "var(--neon-green)" : "var(--neon-red)" }}>
                  {item.globalFlowPct >= 0 ? "+" : ""}{item.globalFlowPct.toFixed(1)}%
                </span>
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export function FlowComparison() {
  const [filter, setFilter] = useState<FilterMode>("all");

  const { data, isLoading, isError } = useGetCoinDCXOverview({
    query: { refetchInterval: 30_000 },
  });

  const items = data?.flowComparison ?? [];
  const maxFlow = items.reduce((m, i) => Math.max(m, Math.abs(i.coinDcxFlowPct), Math.abs(i.globalFlowPct ?? 0)), 1);

  const filtered = items.filter((item) => {
    if (filter === "inflow") return item.coinDcxFlowPct > 0;
    if (filter === "outflow") return item.coinDcxFlowPct < 0;
    return true;
  });

  const filterBtnStyle = (active: boolean) => ({
    padding: "2px 10px",
    borderRadius: "6px",
    fontFamily: "var(--font-mono)",
    fontSize: "10px",
    fontWeight: "bold",
    cursor: "pointer",
    border: `1px solid ${active ? "color-mix(in srgb, var(--neon-blue) 40%, transparent)" : "transparent"}`,
    background: active ? "color-mix(in srgb, var(--neon-blue) 12%, transparent)" : "transparent",
    color: active ? "var(--neon-blue)" : "var(--muted-foreground)",
    transition: "all 0.15s",
  } as React.CSSProperties);

  return (
    <section className="glass-card rounded-2xl overflow-hidden">
      {/* Header */}
      <div
        className="flex items-center justify-between px-5 py-3"
        style={{
          borderBottom: "1px solid color-mix(in srgb, var(--neon-yellow) 15%, transparent)",
          background: "color-mix(in srgb, var(--neon-yellow) 3%, transparent)",
        }}
      >
        <div className="flex items-center gap-2">
          <GitCompare className="h-4 w-4" style={{ color: "var(--neon-yellow)" }} />
          <span className="font-mono font-bold text-sm tracking-wider" style={{ color: "var(--neon-yellow)" }}>
            COINDCX vs GLOBAL SMART FLOW
          </span>
        </div>
        <div className="flex items-center gap-1">
          {(["all", "inflow", "outflow"] as FilterMode[]).map((f) => (
            <button key={f} style={filterBtnStyle(filter === f)} onClick={() => setFilter(f)}>
              {f.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4">
        {isLoading && (
          <div className="flex items-center justify-center gap-3 py-10 text-muted-foreground">
            <RefreshCw className="h-4 w-4 animate-spin" />
            <span className="font-mono text-sm">Loading flow data...</span>
          </div>
        )}

        {isError && (
          <div className="text-center py-10">
            <Wifi className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
            <p className="font-mono text-sm text-muted-foreground">No Live Data</p>
          </div>
        )}

        {data && items.length === 0 && (
          <div className="text-center py-10">
            <p className="font-mono text-sm text-muted-foreground">No Live Data</p>
            <p className="font-mono text-[10px] text-muted-foreground/60 mt-1">
              Waiting for CoinDCX ticker data...
            </p>
          </div>
        )}

        {data && items.length > 0 && (
          <div className="flex flex-col gap-4">
            {/* Top movers row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <TopFlowMover items={items} isInflow={true} />
              <TopFlowMover items={items} isInflow={false} />
            </div>

            {/* Comparison table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr style={{ borderBottom: "1px solid color-mix(in srgb, var(--foreground) 8%, transparent)" }}>
                    {["COIN", "COINDCX FLOW %", "GLOBAL FLOW %", "VOLUME (CDX)", "LIQUIDITY (GLB)", "SIGNAL"].map((h) => (
                      <th
                        key={h}
                        className="text-left py-2 px-3 text-[9px] font-mono font-bold uppercase tracking-widest text-muted-foreground"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => (
                    <tr
                      key={item.symbol}
                      className="transition-colors"
                      style={{ borderBottom: "1px solid color-mix(in srgb, var(--foreground) 5%, transparent)" }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = "color-mix(in srgb, var(--foreground) 3%, transparent)")}
                      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                    >
                      {/* Coin */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <FlowArrow value={item.coinDcxFlowPct} />
                          <div>
                            <p className="font-mono font-bold text-xs text-foreground">{item.symbol}</p>
                            <p className="text-[9px] text-muted-foreground font-mono truncate max-w-[80px]">
                              {item.name !== item.symbol ? item.name : "CoinDCX"}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* CoinDCX Flow */}
                      <td className="py-3 px-3 min-w-[140px]">
                        <FlowBar value={item.coinDcxFlowPct} max={maxFlow} />
                      </td>

                      {/* Global Flow */}
                      <td className="py-3 px-3 min-w-[140px]">
                        {item.globalFlowPct != null ? (
                          <FlowBar value={item.globalFlowPct} max={maxFlow} />
                        ) : (
                          <span className="text-[10px] font-mono text-muted-foreground/50">Not on DEX</span>
                        )}
                      </td>

                      {/* CoinDCX Volume */}
                      <td className="py-3 px-3">
                        <span className="text-xs font-mono text-foreground/80">
                          {item.coinDcxVolume24h.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                        </span>
                        <p className="text-[8px] text-muted-foreground font-mono">coins / 24h</p>
                      </td>

                      {/* Global Liquidity */}
                      <td className="py-3 px-3">
                        <span className="text-xs font-mono text-foreground/80">
                          {fmtUsd(item.globalLiquidityUsd)}
                        </span>
                        {item.globalVolumeUsd24h != null && (
                          <p className="text-[8px] text-muted-foreground font-mono">
                            vol {fmtUsd(item.globalVolumeUsd24h)}
                          </p>
                        )}
                      </td>

                      {/* Signal */}
                      <td className="py-3 px-3">
                        <SignalBadge signal={item.signal as SignalKey} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="text-[9px] text-muted-foreground font-mono text-right">
              CoinDCX flow = 24h price momentum · Global flow = DEX liquidity + price · Updated every 30s
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
