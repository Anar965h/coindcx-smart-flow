import { useState } from "react";
import { useGetSmartMoney, getGetSmartMoneyQueryKey } from "@workspace/api-client-react";
import { formatCurrency, timeAgo, cn } from "@/lib/utils";
import {
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  Brain,
  Droplets,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

type SmartMoneyFlowItem = {
  pairAddress: string;
  tokenName: string;
  tokenSymbol: string;
  chain: string;
  priceUsd: number | null;
  liquidityUsd: number | null;
  liquidityChange5m: number | null;
  liquidityChange1h: number | null;
  liquidityChangeAbs: number | null;
  volumeUsd5m: number | null;
  volumeUsd1h: number | null;
  whaleActivity: string;
  direction: string;
  trendScore: number;
};

const CHAIN_COLORS: Record<string, string> = {
  solana: "#9945ff",
  ethereum: "#627eea",
  base: "#0052ff",
};

function ChainBadge({ chain }: { chain: string }) {
  const color = CHAIN_COLORS[chain.toLowerCase()] ?? "#888";
  return (
    <span
      className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded uppercase tracking-wide"
      style={{ color, background: `${color}20`, border: `1px solid ${color}40` }}
    >
      {chain}
    </span>
  );
}

function WhaleActivityBadge({ activity }: { activity: string }) {
  if (activity === "whale_buy" || activity === "both") {
    return (
      <span className="badge-whale-buy text-[9px] font-mono font-bold px-1.5 py-0.5 rounded">
        🐋 BUY
      </span>
    );
  }
  if (activity === "whale_sell") {
    return (
      <span className="badge-whale-sell text-[9px] font-mono font-bold px-1.5 py-0.5 rounded">
        🐋 SELL
      </span>
    );
  }
  return null;
}

function FlowCard({
  item,
  rank,
  direction,
}: {
  item: SmartMoneyFlowItem;
  rank: number;
  direction: "inflow" | "outflow";
}) {
  const isInflow = direction === "inflow";
  const colorVar = isInflow ? "var(--neon-green)" : "var(--neon-red)";
  const change = item.liquidityChange5m;
  const absChange = item.liquidityChangeAbs;
  const hasWhale = item.whaleActivity !== "none";

  return (
    <div
      className="glass-card rounded-xl overflow-hidden transition-all duration-200 hover:brightness-110"
      style={{
        borderLeft: `3px solid ${colorVar}`,
        background: `color-mix(in srgb, ${colorVar} 4%, var(--glass-bg))`,
      }}
    >
      <div className="p-3 flex flex-col gap-2">
        {/* Header row */}
        <div className="flex items-center gap-2">
          <span
            className="flex-shrink-0 w-5 h-5 rounded-full text-[10px] font-bold font-mono flex items-center justify-center"
            style={{
              background: `color-mix(in srgb, ${colorVar} 20%, transparent)`,
              color: colorVar,
            }}
          >
            {rank}
          </span>
          <span className="font-mono font-bold text-sm text-foreground">{item.tokenSymbol}</span>
          <ChainBadge chain={item.chain} />
          {hasWhale && <WhaleActivityBadge activity={item.whaleActivity} />}
          {hasWhale && (
            <span className="ml-auto flex-shrink-0">
              <span className="relative flex h-2 w-2">
                <span
                  className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-60"
                  style={{ background: colorVar }}
                />
                <span className="relative inline-flex rounded-full h-2 w-2" style={{ background: colorVar }} />
              </span>
            </span>
          )}
        </div>

        {/* Token name */}
        <div className="text-[10px] text-muted-foreground font-mono truncate pl-7">
          {item.tokenName}
        </div>

        {/* Metrics */}
        <div
          className="grid grid-cols-2 gap-2 pt-2 border-t"
          style={{ borderColor: "var(--glass-border)" }}
        >
          <div>
            <div className="section-label mb-0.5 flex items-center gap-1">
              <Droplets className="h-2.5 w-2.5" />
              Liquidity Δ
            </div>
            <div
              className="flex items-center gap-1 font-mono font-bold text-xs"
              style={{ color: colorVar }}
            >
              {isInflow ? (
                <ArrowUpRight className="h-3 w-3 flex-shrink-0" />
              ) : (
                <ArrowDownRight className="h-3 w-3 flex-shrink-0" />
              )}
              {absChange != null ? formatCurrency(Math.abs(absChange)) : "—"}
            </div>
            <div className="font-mono text-[10px] text-muted-foreground">
              {change != null ? `${isInflow ? "+" : ""}${change.toFixed(2)}%` : "—"} 5m
            </div>
          </div>

          <div>
            <div className="section-label mb-0.5">Vol 5m</div>
            <div className="font-mono text-xs text-foreground font-semibold">
              {formatCurrency(item.volumeUsd5m)}
            </div>
            {item.volumeUsd1h != null && (
              <div className="font-mono text-[10px] text-muted-foreground">
                {formatCurrency(item.volumeUsd1h)} 1h
              </div>
            )}
          </div>
        </div>

        {/* Trend bar */}
        <div className="flex items-center gap-2">
          <span className="section-label text-[9px]">Trend</span>
          <div className="flex-1 h-1 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.min(100, item.trendScore)}%`,
                background: colorVar,
              }}
            />
          </div>
          <span className="text-[9px] font-mono" style={{ color: colorVar }}>
            {Math.round(item.trendScore)}
          </span>
          <span
            className="text-[11px] font-bold"
            title={isInflow ? "Bullish" : "Bearish"}
            style={{ color: colorVar }}
          >
            {isInflow ? "↑" : "↓"}
          </span>
        </div>
      </div>
    </div>
  );
}

function FlowColumn({
  title,
  subtitle,
  items,
  direction,
  icon: Icon,
  isLoading,
}: {
  title: string;
  subtitle: string;
  items: SmartMoneyFlowItem[];
  direction: "inflow" | "outflow";
  icon: typeof TrendingUp;
  isLoading: boolean;
}) {
  const isInflow = direction === "inflow";
  const colorVar = isInflow ? "var(--neon-green)" : "var(--neon-red)";

  return (
    <div className="flex-1 min-w-0">
      <div
        className="flex items-center gap-2 mb-3 pb-2 border-b"
        style={{ borderColor: `color-mix(in srgb, ${colorVar} 25%, transparent)` }}
      >
        <Icon className="h-4 w-4" style={{ color: colorVar }} />
        <div>
          <span className="text-sm font-bold font-mono" style={{ color: colorVar }}>
            {title}
          </span>
          <span className="text-[10px] text-muted-foreground font-mono ml-2">{subtitle}</span>
        </div>
        <span className="section-label ml-auto">TOP 3</span>
      </div>

      <div className="flex flex-col gap-2">
        {isLoading ? (
          [...Array(3)].map((_, i) => (
            <div key={i} className="p-3 rounded-xl glass-card">
              <div className="flex items-center gap-2 mb-2">
                <Skeleton className="h-5 w-5 rounded-full" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-12" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            </div>
          ))
        ) : items.length === 0 ? (
          <div
            className="p-6 text-center text-muted-foreground font-mono text-xs border border-dashed rounded-xl"
            style={{ borderColor: "var(--glass-border)" }}
          >
            No live data yet — waiting for liquidity changes
          </div>
        ) : (
          items.map((item, i) => (
            <FlowCard key={item.pairAddress} item={item} rank={i + 1} direction={direction} />
          ))
        )}
      </div>
    </div>
  );
}

function SmartMoneyTable({
  gainers,
  losers,
}: {
  gainers: SmartMoneyFlowItem[];
  losers: SmartMoneyFlowItem[];
}) {
  const allItems = [
    ...gainers.map((g) => ({ ...g, _dir: "inflow" as const })),
    ...losers.map((l) => ({ ...l, _dir: "outflow" as const })),
  ].sort(
    (a, b) =>
      Math.abs(b.liquidityChange5m ?? 0) - Math.abs(a.liquidityChange5m ?? 0)
  );

  if (allItems.length === 0) return null;

  return (
    <div className="border-t" style={{ borderColor: "var(--glass-border)" }}>
      <div className="px-4 pt-3 pb-2 flex items-center gap-2">
        <span className="section-label">Smart Money Table — All Movements</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs font-mono">
          <thead>
            <tr
              className="text-left"
              style={{
                borderBottom: "1px solid var(--glass-border)",
                background: "color-mix(in srgb, var(--neon-cyan) 4%, transparent)",
              }}
            >
              <th className="px-4 py-2 section-label text-left">Coin</th>
              <th className="px-3 py-2 section-label text-left">Chain</th>
              <th className="px-3 py-2 section-label text-right">Liquidity</th>
              <th className="px-3 py-2 section-label text-right">Liq Δ 5m</th>
              <th className="px-3 py-2 section-label text-center">Whale</th>
              <th className="px-3 py-2 section-label text-right">Vol 5m</th>
              <th className="px-3 py-2 section-label text-center">Direction</th>
            </tr>
          </thead>
          <tbody>
            {allItems.map((item) => {
              const isInflow = item._dir === "inflow";
              const colorVar = isInflow ? "var(--neon-green)" : "var(--neon-red)";
              return (
                <tr
                  key={item.pairAddress}
                  className="transition-colors hover:bg-white/5"
                  style={{ borderBottom: "1px solid var(--glass-border)" }}
                >
                  <td className="px-4 py-2.5">
                    <div className="font-bold text-foreground">{item.tokenSymbol}</div>
                    <div
                      className="text-[9px] text-muted-foreground truncate"
                      style={{ maxWidth: "80px" }}
                    >
                      {item.tokenName}
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <ChainBadge chain={item.chain} />
                  </td>
                  <td className="px-3 py-2.5 text-right text-foreground">
                    {formatCurrency(item.liquidityUsd)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-bold" style={{ color: colorVar }}>
                    <span className="flex items-center justify-end gap-1">
                      {isInflow ? (
                        <ArrowUpRight className="h-3 w-3" />
                      ) : (
                        <ArrowDownRight className="h-3 w-3" />
                      )}
                      {item.liquidityChange5m != null
                        ? `${isInflow ? "+" : ""}${item.liquidityChange5m.toFixed(2)}%`
                        : "—"}
                    </span>
                    <div className="text-[9px] text-muted-foreground font-normal text-right">
                      {item.liquidityChangeAbs != null
                        ? formatCurrency(Math.abs(item.liquidityChangeAbs))
                        : ""}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    {item.whaleActivity !== "none" ? (
                      <WhaleActivityBadge activity={item.whaleActivity} />
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right text-foreground">
                    {formatCurrency(item.volumeUsd5m)}
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <span
                      className="text-base font-bold"
                      title={isInflow ? "Bullish — Liquidity Inflow" : "Bearish — Liquidity Outflow"}
                      style={{ color: colorVar }}
                    >
                      {isInflow ? "↑" : "↓"}
                    </span>
                    <div className="text-[9px] font-mono" style={{ color: colorVar }}>
                      {isInflow ? "Bullish" : "Bearish"}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const TIMEFRAME_LABELS: Record<string, string> = {
  "5m": "5 min",
  "15m": "15 min",
  "1h": "1 hour",
  "4h": "4 hours",
};

export function SmartMoneyFlow() {
  const [timeframe, setTimeframe] = useState<"5m" | "15m" | "1h" | "4h">("5m");

  const { data, isLoading } = useGetSmartMoney({
    query: {
      refetchInterval: 10000,
      queryKey: getGetSmartMoneyQueryKey(),
    },
  });

  const gainers = (data?.rapidGainers ?? []) as SmartMoneyFlowItem[];
  const losers = (data?.rapidLosers ?? []) as SmartMoneyFlowItem[];

  const TIMEFRAMES = ["5m", "15m", "1h", "4h"] as const;

  return (
    <div className="glass-card rounded-xl overflow-hidden">
      {/* Header */}
      <div
        className="px-4 py-3 border-b flex flex-col sm:flex-row sm:items-center gap-3"
        style={{ borderColor: "var(--glass-border)" }}
      >
        <div className="flex items-center gap-2">
          <Brain className="h-4 w-4 neon-cyan" />
          <h2 className="text-sm font-bold text-foreground uppercase tracking-wider font-mono">
            Smart Money Flow
          </h2>
        </div>

        {/* Timeframe tabs */}
        <div className="flex items-center gap-1 sm:ml-4">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={cn(
                "text-[10px] font-mono font-bold px-2 py-1 rounded transition-all",
                timeframe === tf
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
              style={
                timeframe === tf
                  ? {
                      background: "color-mix(in srgb, var(--neon-cyan) 15%, transparent)",
                      border: "1px solid color-mix(in srgb, var(--neon-cyan) 30%, transparent)",
                      color: "var(--neon-cyan)",
                    }
                  : {
                      background: "color-mix(in srgb, var(--glass-border) 50%, transparent)",
                      border: "1px solid var(--glass-border)",
                    }
              }
            >
              {tf}
            </button>
          ))}
          {timeframe !== "5m" && (
            <span className="text-[9px] text-muted-foreground font-mono ml-1">
              (showing 5m data)
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 sm:ml-auto">
          <div className="flex items-center gap-2 text-[10px] font-mono text-muted-foreground">
            <span className="flex items-center gap-1 neon-green">
              <ArrowUpRight className="h-3 w-3" />
              Inflow
            </span>
            <span className="flex items-center gap-1 neon-red">
              <ArrowDownRight className="h-3 w-3" />
              Outflow
            </span>
          </div>
          <div className="live-dot" />
        </div>
      </div>

      {/* Totals bar */}
      {data?.topMovers && (
        <div
          className="grid grid-cols-2 md:grid-cols-4 gap-px"
          style={{ background: "var(--glass-border)" }}
        >
          {[
            {
              label: "Total Liq Added",
              value: formatCurrency(data.topMovers.totalLiquidityAdded),
              color: "var(--neon-green)",
            },
            {
              label: "Total Liq Removed",
              value: formatCurrency(data.topMovers.totalLiquidityRemoved),
              color: "var(--neon-red)",
            },
            {
              label: "Whale Buy Vol",
              value: formatCurrency(data.topMovers.totalWhaleBuys),
              color: "var(--neon-green)",
            },
            {
              label: "Whale Sell Vol",
              value: formatCurrency(data.topMovers.totalWhaleSells),
              color: "var(--neon-red)",
            },
          ].map(({ label, value, color }) => (
            <div
              key={label}
              className="px-4 py-2.5 text-center"
              style={{ background: "hsl(var(--card))" }}
            >
              <div className="section-label mb-1">{label}</div>
              <div className="font-mono font-bold text-sm" style={{ color }}>
                {value}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Two columns */}
      <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-6">
        <FlowColumn
          title="Top Liquidity Inflow"
          subtitle="coins gaining liquidity"
          items={gainers}
          direction="inflow"
          icon={TrendingUp}
          isLoading={isLoading}
        />
        <FlowColumn
          title="Top Liquidity Outflow"
          subtitle="coins losing liquidity"
          items={losers}
          direction="outflow"
          icon={TrendingDown}
          isLoading={isLoading}
        />
      </div>

      {/* Summary table */}
      {!isLoading && (gainers.length > 0 || losers.length > 0) && (
        <SmartMoneyTable gainers={gainers} losers={losers} />
      )}

      {data?.lastUpdated && (
        <div
          className="px-4 py-2 text-[10px] text-muted-foreground font-mono text-right border-t"
          style={{ borderColor: "var(--glass-border)" }}
        >
          Updated {timeAgo(data.lastUpdated)} · {TIMEFRAME_LABELS[timeframe]} view
        </div>
      )}
    </div>
  );
}
