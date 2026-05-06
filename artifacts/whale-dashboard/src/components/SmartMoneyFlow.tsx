import { useGetSmartMoney, getGetSmartMoneyQueryKey } from "@workspace/api-client-react";
import { formatCurrency, formatPercent, timeAgo } from "@/lib/utils";
import { TrendingUp, TrendingDown, Droplets, ArrowUpRight, ArrowDownRight, Brain } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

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

function FlowRow({
  item,
  rank,
  direction,
}: {
  item: SmartMoneyFlowItem;
  rank: number;
  direction: "inflow" | "outflow";
}) {
  const isInflow = direction === "inflow";
  const change = item.liquidityChange5m;
  const absChange = item.liquidityChangeAbs;

  return (
    <div className={cn(
      "flex items-center gap-3 p-3 rounded-lg transition-all duration-200 border cursor-default",
      "glass-card glass-card-hover",
      isInflow
        ? "border-[color-mix(in_srgb,var(--neon-green)_15%,transparent)]"
        : "border-[color-mix(in_srgb,var(--neon-red)_15%,transparent)]"
    )}>
      {/* Rank */}
      <div className={cn(
        "flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold font-mono",
        isInflow
          ? "bg-[color-mix(in_srgb,var(--neon-green)_20%,transparent)] text-[var(--neon-green)]"
          : "bg-[color-mix(in_srgb,var(--neon-red)_20%,transparent)] text-[var(--neon-red)]"
      )}>
        #{rank}
      </div>

      {/* Token info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-mono font-bold text-sm text-foreground">{item.tokenSymbol}</span>
          <span className="text-[9px] uppercase font-mono text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded">
            {item.chain}
          </span>
          {(item.whaleActivity === "whale_buy" || item.whaleActivity === "both") && (
            <span className="text-[9px] font-bold badge-whale-buy px-1.5 py-0.5 rounded font-mono">🐋</span>
          )}
        </div>
        <div className="text-[10px] text-muted-foreground font-mono mt-0.5 truncate">
          {item.tokenName}
        </div>
      </div>

      {/* Liquidity change */}
      <div className="text-right flex-shrink-0">
        <div className={cn(
          "font-mono font-bold text-sm flex items-center gap-1",
          isInflow ? "neon-green" : "neon-red"
        )}>
          {isInflow ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
          {change != null ? `${isInflow ? "+" : ""}${change.toFixed(1)}%` : "-"}
        </div>
        <div className="text-[10px] text-muted-foreground font-mono">
          {absChange != null ? formatCurrency(Math.abs(absChange)) : "-"} liq
        </div>
      </div>

      {/* Volume */}
      <div className="text-right flex-shrink-0 hidden md:block">
        <div className="font-mono text-xs text-foreground">{formatCurrency(item.volumeUsd5m)}</div>
        <div className="text-[10px] text-muted-foreground font-mono">vol 5m</div>
      </div>

      {/* Trend score bar */}
      <div className="flex-shrink-0 hidden lg:flex flex-col items-end gap-1">
        <div className="text-[10px] text-muted-foreground font-mono">score</div>
        <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
          <div
            className={cn("h-full rounded-full transition-all", isInflow ? "bg-[var(--neon-green)]" : "bg-[var(--neon-red)]")}
            style={{ width: `${Math.min(100, item.trendScore)}%` }}
          />
        </div>
      </div>
    </div>
  );
}

function SmartMoneyColumn({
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

  return (
    <div className="flex-1 min-w-0">
      <div className={cn(
        "flex items-center gap-2 mb-3 pb-2 border-b",
        isInflow
          ? "border-[color-mix(in_srgb,var(--neon-green)_20%,transparent)]"
          : "border-[color-mix(in_srgb,var(--neon-red)_20%,transparent)]"
      )}>
        <Icon className={cn("h-4 w-4", isInflow ? "neon-green" : "neon-red")} />
        <span className={cn("text-sm font-bold font-mono", isInflow ? "neon-green" : "neon-red")}>
          {title}
        </span>
        <span className="section-label ml-auto">top 3</span>
      </div>

      <div className="flex flex-col gap-2">
        {isLoading ? (
          [...Array(3)].map((_, i) => (
            <div key={i} className="p-3 rounded-lg glass-card">
              <div className="flex items-center gap-3">
                <Skeleton className="h-6 w-6 rounded-full" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-24 mb-1" />
                  <Skeleton className="h-3 w-16" />
                </div>
                <Skeleton className="h-5 w-16" />
              </div>
            </div>
          ))
        ) : items.length === 0 ? (
          <div className="p-6 text-center text-muted-foreground font-mono text-xs">
            No data yet — waiting for liquidity changes
          </div>
        ) : (
          items.map((item, i) => (
            <FlowRow key={item.pairAddress} item={item} rank={i + 1} direction={direction} />
          ))
        )}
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

  return (
    <div className="glass-card rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-[var(--glass-border)] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Brain className="h-4 w-4 neon-cyan" />
          <h2 className="text-sm font-bold text-foreground uppercase tracking-wider font-mono">
            Smart Money Flow
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-[10px] font-mono text-muted-foreground">
            <span className="neon-green">▲ inflow</span>
            <span className="neon-red">▼ outflow</span>
          </div>
          <div className="live-dot" />
        </div>
      </div>

      {/* Top movers summary */}
      {data?.topMovers && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-[var(--glass-border)]">
          {[
            { label: "Liq Added", value: formatCurrency(data.topMovers.totalLiquidityAdded), color: "neon-green" },
            { label: "Liq Removed", value: formatCurrency(data.topMovers.totalLiquidityRemoved), color: "neon-red" },
            { label: "Whale Buys", value: formatCurrency(data.topMovers.totalWhaleBuys), color: "neon-green" },
            { label: "Whale Sells", value: formatCurrency(data.topMovers.totalWhaleSells), color: "neon-red" },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-[hsl(var(--card))] px-3 py-2 text-center">
              <div className="section-label mb-1">{label}</div>
              <div className={cn("font-mono font-bold text-sm", color)}>{value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Columns */}
      <div className="p-4 flex flex-col md:flex-row gap-6">
        <SmartMoneyColumn
          title="Rapid Gainers"
          items={(data?.rapidGainers ?? []) as SmartMoneyFlowItem[]}
          direction="inflow"
          icon={TrendingUp}
          isLoading={isLoading}
        />
        <div className="hidden md:block w-px bg-[var(--glass-border)]" />
        <SmartMoneyColumn
          title="Rapid Losers"
          items={(data?.rapidLosers ?? []) as SmartMoneyFlowItem[]}
          direction="outflow"
          icon={TrendingDown}
          isLoading={isLoading}
        />
      </div>

      {data?.lastUpdated && (
        <div className="px-4 pb-2 text-[10px] text-muted-foreground font-mono text-right">
          Updated {timeAgo(data.lastUpdated)}
        </div>
      )}
    </div>
  );
}
