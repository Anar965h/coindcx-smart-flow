import { useGetCoinDCXOverview } from "@workspace/api-client-react";
import { TrendingUp, TrendingDown, IndianRupee, RefreshCw, Wifi } from "lucide-react";

function fmtInr(val: number): string {
  if (val >= 1_00_00_000) return `₹${(val / 1_00_00_000).toFixed(2)}Cr`;
  if (val >= 1_00_000) return `₹${(val / 1_00_000).toFixed(2)}L`;
  if (val >= 1_000) return `₹${(val / 1_000).toFixed(2)}K`;
  if (val >= 1) return `₹${val.toFixed(2)}`;
  if (val >= 0.01) return `₹${val.toFixed(4)}`;
  return `₹${val.toExponential(2)}`;
}

function fmtVol(val: number): string {
  if (val >= 1_00_00_000) return `${(val / 1_00_00_000).toFixed(2)}Cr`;
  if (val >= 1_00_000) return `${(val / 1_00_000).toFixed(2)}L`;
  if (val >= 1_000) return `${(val / 1_000).toFixed(2)}K`;
  return val.toFixed(2);
}

interface TickerCardProps {
  rank: number;
  symbol: string;
  lastPriceInr: number;
  change24h: number;
  volume24h: number;
  high24h: number;
  low24h: number;
  isGainer: boolean;
}

function TickerCard({ rank, symbol, lastPriceInr, change24h, volume24h, high24h, low24h, isGainer }: TickerCardProps) {
  const color = isGainer ? "var(--neon-green)" : "var(--neon-red)";
  const colorFaded = isGainer
    ? "color-mix(in srgb, var(--neon-green) 12%, transparent)"
    : "color-mix(in srgb, var(--neon-red) 12%, transparent)";
  const borderColor = isGainer
    ? "color-mix(in srgb, var(--neon-green) 30%, transparent)"
    : "color-mix(in srgb, var(--neon-red) 30%, transparent)";
  const Icon = isGainer ? TrendingUp : TrendingDown;

  return (
    <div
      className="glass-card relative overflow-hidden rounded-xl p-4 flex flex-col gap-2 transition-all hover:scale-[1.01]"
      style={{
        border: `1px solid ${borderColor}`,
        boxShadow: `0 0 18px ${colorFaded}, inset 0 0 20px ${colorFaded}`,
      }}
    >
      {/* Rank badge */}
      <span
        className="absolute top-3 right-3 text-[10px] font-bold font-mono px-2 py-0.5 rounded-full"
        style={{ background: colorFaded, color }}
      >
        #{rank}
      </span>

      {/* Symbol row */}
      <div className="flex items-center gap-2">
        <div
          className="p-1.5 rounded-lg"
          style={{ background: colorFaded, border: `1px solid ${borderColor}` }}
        >
          <Icon className="h-4 w-4" style={{ color }} />
        </div>
        <div>
          <p className="font-bold font-mono text-sm tracking-wide" style={{ color }}>
            {symbol}
          </p>
          <p className="text-[9px] text-muted-foreground font-mono uppercase tracking-widest">
            CoinDCX // INR
          </p>
        </div>
        <div
          className="ml-auto text-lg font-bold font-mono"
          style={{ color }}
        >
          {change24h >= 0 ? "+" : ""}{change24h.toFixed(2)}%
        </div>
      </div>

      {/* Price */}
      <div className="flex items-center gap-1">
        <IndianRupee className="h-3 w-3 text-muted-foreground" />
        <span className="text-foreground font-mono font-semibold text-sm">
          {fmtInr(lastPriceInr).replace("₹", "")}
        </span>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-2 mt-1">
        <div>
          <p className="text-[8px] text-muted-foreground font-mono uppercase">Vol 24h</p>
          <p className="text-[11px] font-mono font-semibold text-foreground">{fmtVol(volume24h)}</p>
        </div>
        <div>
          <p className="text-[8px] text-muted-foreground font-mono uppercase">High</p>
          <p className="text-[11px] font-mono font-semibold" style={{ color: "var(--neon-green)" }}>
            {fmtInr(high24h)}
          </p>
        </div>
        <div>
          <p className="text-[8px] text-muted-foreground font-mono uppercase">Low</p>
          <p className="text-[11px] font-mono font-semibold" style={{ color: "var(--neon-red)" }}>
            {fmtInr(low24h)}
          </p>
        </div>
      </div>

      {/* Glow bar at bottom */}
      <div
        className="absolute bottom-0 left-0 right-0 h-[2px]"
        style={{
          background: `linear-gradient(90deg, transparent, ${color}, transparent)`,
          opacity: 0.6,
        }}
      />
    </div>
  );
}

export function CoinDCXPanel() {
  const { data, isLoading, isError, dataUpdatedAt } = useGetCoinDCXOverview({
    query: { refetchInterval: 30_000 },
  });

  const secsAgo = dataUpdatedAt
    ? Math.round((Date.now() - dataUpdatedAt) / 1000)
    : null;

  return (
    <section className="glass-card rounded-2xl overflow-hidden">
      {/* Header */}
      <div
        className="flex items-center justify-between px-5 py-3"
        style={{
          borderBottom: "1px solid color-mix(in srgb, var(--neon-blue) 15%, transparent)",
          background: "color-mix(in srgb, var(--neon-blue) 4%, transparent)",
        }}
      >
        <div className="flex items-center gap-2">
          <span
            className="inline-block w-2 h-2 rounded-full animate-pulse"
            style={{
              background: isLoading ? "var(--neon-yellow)" : isError ? "var(--neon-red)" : "var(--neon-green)",
              boxShadow: `0 0 8px ${isLoading ? "var(--neon-yellow)" : isError ? "var(--neon-red)" : "var(--neon-green)"}`,
            }}
          />
          <span className="font-mono font-bold text-sm tracking-wider neon-blue">
            COINDCX MARKET
          </span>
          {data && (
            <span className="text-[9px] font-mono text-muted-foreground uppercase tracking-widest">
              {data.totalListed} COINS LISTED
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {secsAgo != null && (
            <span className="text-[10px] text-muted-foreground font-mono flex items-center gap-1">
              <RefreshCw className="h-3 w-3" />
              {secsAgo}s ago
            </span>
          )}
          <span
            className="text-[9px] font-mono px-2 py-0.5 rounded-full"
            style={{
              background: "color-mix(in srgb, var(--neon-blue) 10%, transparent)",
              border: "1px solid color-mix(in srgb, var(--neon-blue) 25%, transparent)",
              color: "var(--neon-blue)",
            }}
          >
            LIVE
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="p-4">
        {isLoading && (
          <div className="flex items-center justify-center gap-3 py-10 text-muted-foreground">
            <RefreshCw className="h-4 w-4 animate-spin" />
            <span className="font-mono text-sm">Fetching CoinDCX data...</span>
          </div>
        )}

        {isError && (
          <div className="text-center py-10">
            <Wifi className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />
            <p className="font-mono text-sm text-muted-foreground">No Live Data</p>
            <p className="font-mono text-[10px] text-muted-foreground/60 mt-1">
              CoinDCX API unavailable
            </p>
          </div>
        )}

        {data && data.gainers.length === 0 && (
          <div className="text-center py-10">
            <p className="font-mono text-sm text-muted-foreground">No Live Data</p>
            <p className="font-mono text-[10px] text-muted-foreground/60 mt-1">
              Waiting for CoinDCX ticker data...
            </p>
          </div>
        )}

        {data && data.gainers.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Top Gainers */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="h-4 w-4" style={{ color: "var(--neon-green)" }} />
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--neon-green)" }}>
                  Top Gainers
                </span>
                <span className="text-[9px] text-muted-foreground font-mono">24h change</span>
              </div>
              <div className="flex flex-col gap-3">
                {data.gainers.map((t, i) => (
                  <TickerCard
                    key={t.market}
                    rank={i + 1}
                    symbol={t.symbol}
                    lastPriceInr={t.lastPriceInr}
                    change24h={t.change24h}
                    volume24h={t.volume24h}
                    high24h={t.high24h}
                    low24h={t.low24h}
                    isGainer={true}
                  />
                ))}
              </div>
            </div>

            {/* Top Losers */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <TrendingDown className="h-4 w-4" style={{ color: "var(--neon-red)" }} />
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--neon-red)" }}>
                  Top Losers
                </span>
                <span className="text-[9px] text-muted-foreground font-mono">24h change</span>
              </div>
              <div className="flex flex-col gap-3">
                {data.losers.map((t, i) => (
                  <TickerCard
                    key={t.market}
                    rank={i + 1}
                    symbol={t.symbol}
                    lastPriceInr={t.lastPriceInr}
                    change24h={t.change24h}
                    volume24h={t.volume24h}
                    high24h={t.high24h}
                    low24h={t.low24h}
                    isGainer={false}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
