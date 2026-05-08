import { useGetTokens, getGetTokensQueryKey } from "@workspace/api-client-react";
import { formatCurrency, cn } from "@/lib/utils";
import { TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight, Zap } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useMemo } from "react";

const CHAIN_COLORS: Record<string, string> = {
  solana: "#9945ff",
  ethereum: "#627eea",
  base: "#0052ff",
};

function ChainPill({ chain }: { chain: string }) {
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

function MoverCard({
  rank,
  symbol,
  name,
  chain,
  price,
  change5m,
  change24h,
  volume,
  liquidity,
  whaleActivity,
  direction,
}: {
  rank: number;
  symbol: string;
  name: string;
  chain: string;
  price: number | null;
  change5m: number | null;
  change24h: number | null;
  volume: number | null;
  liquidity: number | null;
  whaleActivity: string;
  direction: "up" | "down";
}) {
  const isUp = direction === "up";
  const colorVar = isUp ? "var(--neon-green)" : "var(--neon-red)";
  const changeVal = change5m ?? change24h;
  const hasWhale = whaleActivity !== "none";

  return (
    <div
      className="glass-card rounded-xl p-3 flex flex-col gap-2 transition-all duration-200 hover:brightness-110 cursor-default"
      style={{
        borderTop: `2px solid ${colorVar}`,
        background: `color-mix(in srgb, ${colorVar} 3%, var(--glass-bg))`,
      }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className="text-[10px] font-bold font-mono w-4 h-4 rounded flex items-center justify-center flex-shrink-0"
            style={{ background: `color-mix(in srgb, ${colorVar} 15%, transparent)`, color: colorVar }}
          >
            {rank}
          </span>
          <span className="font-mono font-bold text-sm text-foreground truncate">{symbol}</span>
          {hasWhale && (
            <span className="text-[10px] flex-shrink-0">🐋</span>
          )}
        </div>
        <div
          className="flex items-center gap-0.5 font-mono font-bold text-sm flex-shrink-0"
          style={{ color: colorVar }}
        >
          {isUp ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
          {changeVal != null ? `${Math.abs(changeVal).toFixed(2)}%` : "—"}
        </div>
      </div>

      {/* Chain + name */}
      <div className="flex items-center gap-1.5">
        <ChainPill chain={chain} />
        <span className="text-[10px] text-muted-foreground font-mono truncate">{name}</span>
      </div>

      {/* Price + vol */}
      <div className="grid grid-cols-2 gap-1 pt-1 border-t" style={{ borderColor: "var(--glass-border)" }}>
        <div>
          <div className="text-[9px] text-muted-foreground font-mono uppercase tracking-wide mb-0.5">Price</div>
          <div className="font-mono text-xs text-foreground font-semibold">
            {price != null
              ? price < 0.001
                ? `$${price.toExponential(2)}`
                : `$${price.toFixed(price < 1 ? 5 : 4)}`
              : "—"}
          </div>
        </div>
        <div>
          <div className="text-[9px] text-muted-foreground font-mono uppercase tracking-wide mb-0.5">Vol 5m</div>
          <div className="font-mono text-xs text-foreground font-semibold">{formatCurrency(volume)}</div>
        </div>
      </div>

      {/* Liquidity bar */}
      {liquidity != null && (
        <div className="flex items-center gap-2">
          <span className="text-[9px] text-muted-foreground font-mono">Liq</span>
          <span className="text-[10px] font-mono font-semibold text-foreground">{formatCurrency(liquidity)}</span>
          {hasWhale && (
            <span className="ml-auto flex-shrink-0 flex h-2 w-2 relative">
              <span
                className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-60"
                style={{ background: colorVar }}
              />
              <span className="relative inline-flex rounded-full h-2 w-2" style={{ background: colorVar }} />
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function MoversColumn({
  title,
  items,
  direction,
  icon: Icon,
  isLoading,
}: {
  title: string;
  items: ReturnType<typeof useGetTokens>["data"] extends (infer T)[] | undefined ? T[] : never;
  direction: "up" | "down";
  icon: typeof TrendingUp;
  isLoading: boolean;
}) {
  const isUp = direction === "up";
  const colorVar = isUp ? "var(--neon-green)" : "var(--neon-red)";

  return (
    <div className="flex-1 min-w-0">
      {/* Column header */}
      <div
        className="flex items-center gap-2 mb-3 pb-2 border-b"
        style={{ borderColor: `color-mix(in srgb, ${colorVar} 30%, transparent)` }}
      >
        <Icon className="h-4 w-4" style={{ color: colorVar }} />
        <span className="font-mono font-bold text-sm" style={{ color: colorVar }}>{title}</span>
        <span className="section-label ml-auto">5m change</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-1 lg:grid-cols-3 gap-2">
        {isLoading ? (
          [...Array(3)].map((_, i) => (
            <div key={i} className="glass-card rounded-xl p-3">
              <Skeleton className="h-4 w-24 mb-2" />
              <Skeleton className="h-3 w-16 mb-2" />
              <Skeleton className="h-8 w-full" />
            </div>
          ))
        ) : items.length === 0 ? (
          <div
            className="col-span-3 text-center text-muted-foreground font-mono text-xs py-6 border border-dashed rounded-xl"
            style={{ borderColor: "var(--glass-border)" }}
          >
            No live data yet
          </div>
        ) : (
          items.map((token, i) => (
            <MoverCard
              key={token.pairAddress}
              rank={i + 1}
              symbol={token.symbol}
              name={token.name}
              chain={token.chain}
              price={token.priceUsd}
              change5m={token.priceChange5m}
              change24h={token.priceChange24h}
              volume={token.volumeUsd5m}
              liquidity={token.liquidityUsd}
              whaleActivity={token.whaleActivity}
              direction={direction}
            />
          ))
        )}
      </div>
    </div>
  );
}

export function RapidMovers() {
  const { data: tokens, isLoading } = useGetTokens(
    { limit: 50 },
    {
      query: {
        refetchInterval: 10000,
        queryKey: getGetTokensQueryKey({ limit: 50 }),
      },
    }
  );

  const { gainers, losers } = useMemo(() => {
    if (!tokens) return { gainers: [], losers: [] };

    const withChange = tokens.filter((t) => t.priceChange5m != null && (t.liquidityUsd ?? 0) > 5000);

    const sorted = [...withChange].sort((a, b) => (b.priceChange5m ?? 0) - (a.priceChange5m ?? 0));

    return {
      gainers: sorted.filter((t) => (t.priceChange5m ?? 0) > 0).slice(0, 3),
      losers: [...sorted].reverse().filter((t) => (t.priceChange5m ?? 0) < 0).slice(0, 3),
    };
  }, [tokens]);

  return (
    <div className="glass-card rounded-xl overflow-hidden">
      {/* Header */}
      <div
        className="px-4 py-3 border-b flex items-center justify-between"
        style={{ borderColor: "var(--glass-border)" }}
      >
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 neon-amber" />
          <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-foreground">
            Rapid Gainers &amp; Losers
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="section-label">top 3 per side</span>
          <div className="live-dot" />
        </div>
      </div>

      {/* Two columns */}
      <div className="p-4 flex flex-col lg:flex-row gap-6">
        <MoversColumn
          title="Rapid Gainers"
          items={gainers as Parameters<typeof MoversColumn>[0]["items"]}
          direction="up"
          icon={TrendingUp}
          isLoading={isLoading}
        />
        <div className="hidden lg:block w-px" style={{ background: "var(--glass-border)" }} />
        <MoversColumn
          title="Rapid Losers"
          items={losers as Parameters<typeof MoversColumn>[0]["items"]}
          direction="down"
          icon={TrendingDown}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}
