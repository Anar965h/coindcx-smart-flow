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

function ChainBadge({ chain }: { chain: string }) {
  const colors: Record<string, string> = {
    solana: "#9945ff",
    ethereum: "#627eea",
    base: "#0052ff",
  };
  const color = colors[chain.toLowerCase()] ?? "#888";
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
      <span className="badge-whale-buy text-[9px] font-mono font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5">
        🐋 BUY
      </span>
    );
  }
  if (activity === "whale_sell") {
    return (
      <span className="badge-whale-sell text-[9px] font-mono font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5">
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
      className="glass-card rounded-lg overflow-hidden transition-all duration-200 hover:brightness-110"
      style={{
        borderLeft: `3px solid ${colorVar}`,
        background: `color-mix(in srgb, ${colorVar} 4%, var(--glass-bg))`,
      }}
    >
      <div className="p-3 flex flex-col gap-2">
        {/* Top row: rank + symbol + chain + whale badge */}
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

        {/* Metrics row */}
        <div className="grid grid-cols-2 gap-2 pt-1 border-t" style={{ borderColor: "var(--glass-border)" }}>
          {/* Liquidity change */}
          <div>
            <div className="section-label mb-0.5 flex items-center gap-1">
              <Droplets className="h-2.5 w-2.5" />
              Liquidity
            </div>
            <div className="flex items-center gap-1 font-mono font-bold text-xs" style={{ color: colorVar }}>
              {isInflow ? (
                <ArrowUpRight className="h-3 w-3 flex-shrink-0" />
              ) : (
                <ArrowDownRight className="h-3 w-3 flex-shrink-0" />
              )}
              {absChange != null ? formatCurrency(Math.abs(absChange)) : "-"}
            </div>
            <div className="font-mono text-[10px] text-muted-foreground">
              {change != null ? `${isInflow ? "+" : ""}${change.toFixed(2)}%` : "-"} 5m
            </div>
          </div>

          {/* Volume */}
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

        {/* Trend score bar */}
        <div className="flex items-center gap-2">
          <span className="section-label text-[9px]">Trend</span>
          <div className="flex-1 h-1 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, item.trendScore)}%`, background: colorVar }}
            />
          </div>
          <span className="text-[9px] font-mono" style={{ color: colorVar }}>
            {Math.round(item.trendScore)}
          </span>
          {/* Direction indicator */}
          <span
            className="text-[11px] font-bold ml-1"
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
  items,
  direction,
  icon: Icon,
  isLoading,
}: {
  title: string;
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
        <span className="text-sm font-bold font-mono" style={{ color: colorVar }}>
          {title}
        </span>
        <span className="section-label ml-auto">TOP 3</span>
      </div>

      <div className="flex flex-col gap-2">
        {isLoading ? (
          [...Array(3)].map((_, i) => (
            <div key={i} className="p-3 rounded-lg glass-card">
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
          <div className="p-6 text-center text-muted-foreground font-mono text-xs border border-dashed rounded-lg" style={{ borderColor: "var(--glass-border)" }}>
            Waiting for liquidity changes...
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

function SmartMoneyTable({ gainers, losers }: { gainers: SmartMoneyFlowItem[]; losers: SmartMoneyFlowItem[] }) {
  const allItems = [
    ...gainers.map((g) => ({ ...g, direction: "inflow" as const })),
    ...losers.map((l) => ({ ...l, direction: "outflow" as const })),
  ].sort((a, b) => Math.abs(b.liquidityChange5m ?? 0) - Math.abs(a.liquidityChange5m ?? 0));

  if (allItems.length === 0) return null;

  return (
    <div className="mt-4 border-t" style={{ borderColor: "var(--glass-border)" }}>
      <div className="px-4 pt-3 pb-2">
        <span className="section-label">Smart Money Table — All Movements</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs font-mono">
          <thead>
            <tr style={{ borderBottom: "1px solid var(--glass-border)", background: "color-mix(in srgb, var(--neon-cyan) 4%, transparent)" }}>
              <th className="text-left px-4 py-2 section-label">Coin</th>
              <th className="text-left px-3 py-2 section-label">Chain</th>
              <th className="text-right px-3 py-2 section-label">Liquidity</th>
              <th className="text-right px-3 py-2 section-label">Liq Δ 5m</th>
              <th className="text-center px-3 py-2 section-label">Whale</th>
              <th className="text-right px-3 py-2 section-label">Vol 5m</th>
              <th className="text-center px-3 py-2 section-label">Direction</th>
            </tr>
          </thead>
          <tbody>
            {allItems.map((item) => {
              const isInflow = item.direction === "inflow";
              const colorVar = isInflow ? "var(--neon-green)" : "var(--neon-red)";
              return (
                <tr
                  key={item.pairAddress}
                  className="transition-colors hover:bg-white/5"
                  style={{ borderBottom: "1px solid var(--glass-border)" }}
                >
                  <td className="px-4 py-2">
                    <div className="font-bold text-foreground">{item.tokenSymbol}</div>
                    <div className="text-[9px] text-muted-foreground truncate max-w-[80px]">{item.tokenName}</div>
                  </td>
                  <td className="px-3 py-2">
                    <ChainBadge chain={item.chain} />
                  </td>
                  <td className="px-3 py-2 text-right text-foreground">
                    {formatCurrency(item.liquidityUsd)}
                  </td>
                  <td className="px-3 py-2 text-right font-bold" style={{ color: colorVar }}>
                    <span className="flex items-center justify-end gap-1">
                      {isInflow ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                      {item.liquidityChange5m != null
                        ? `${isInflow ? "+" : ""}${item.liquidityChange5m.toFixed(2)}%`
                        : "-"}
                    </span>
                    <div className="text-[9px] text-muted-foreground font-normal text-right">
                      {item.liquidityChangeAbs != null ? formatCurrency(Math.abs(item.liquidityChangeAbs)) : ""}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-center">
                    {item.whaleActivity !== "none" ? (
                      <WhaleActivityBadge activity={item.whaleActivity} />
                    ) : (
                      <span className="text-muted-foreground text-[10px]">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-right text-foreground">
                    {formatCurrency(item.volumeUsd5m)}
                  </td>
                  <td className="px-3 py-2 text-center">
                    <span
                      className="text-base font-bold leading-none"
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

export function SmartMoneyFlow() {
  const { data, isLoading } = useGetSmartMoney({
    query: {
      refetchInterval: 10000,
      queryKey: getGetSmartMoneyQueryKey(),
    },
  });

  const gainers = (data?.rapidGainers ?? []) as SmartMoneyFlowItem[];
  const losers = (data?.rapidLosers ?? []) as SmartMoneyFlowItem[];

  return (
    <div className="glass-card rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b flex items-center justify-between" style={{ borderColor: "var(--glass-border)" }}>
        <div className="flex items-center gap-2">
          <Brain className="h-4 w-4 neon-cyan" />
          <h2 className="text-sm font-bold text-foreground uppercase tracking-wider font-mono">
            Smart Money Flow
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-3 text-[10px] font-mono text-muted-foreground">
            <span className="flex items-center gap-1 neon-green"><ArrowUpRight className="h-3 w-3" /> Inflow</span>
            <span className="flex items-center gap-1 neon-red"><ArrowDownRight className="h-3 w-3" /> Outflow</span>
          </div>
          <div className="live-dot" />
        </div>
      </div>

      {/* Totals bar */}
      {data?.topMovers && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-px" style={{ background: "var(--glass-border)" }}>
          {[
            { label: "Total Liq Added", value: formatCurrency(data.topMovers.totalLiquidityAdded), color: "var(--neon-green)" },
            { label: "Total Liq Removed", value: formatCurrency(data.topMovers.totalLiquidityRemoved), color: "var(--neon-red)" },
            { label: "Whale Buy Vol", value: formatCurrency(data.topMovers.totalWhaleBuys), color: "var(--neon-green)" },
            { label: "Whale Sell Vol", value: formatCurrency(data.topMovers.totalWhaleSells), color: "var(--neon-red)" },
          ].map(({ label, value, color }) => (
            <div key={label} className="px-4 py-2.5 text-center" style={{ background: "hsl(var(--card))" }}>
              <div className="section-label mb-1">{label}</div>
              <div className="font-mono font-bold text-sm" style={{ color }}>{value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Two-column cards */}
      <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-6">
        <FlowColumn
          title="Top Liquidity Inflow"
          items={gainers}
          direction="inflow"
          icon={TrendingUp}
          isLoading={isLoading}
        />
        <FlowColumn
          title="Top Liquidity Outflow"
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
        <div className="px-4 py-2 text-[10px] text-muted-foreground font-mono text-right border-t" style={{ borderColor: "var(--glass-border)" }}>
          Updated {timeAgo(data.lastUpdated)}
        </div>
      )}
    </div>
  );
}
