import {
  useGetStats,
  getGetStatsQueryKey,
  useGetAlerts,
  getGetAlertsQueryKey,
} from "@workspace/api-client-react";
import { formatCurrency, formatNumber, timeAgo, cn } from "@/lib/utils";
import {
  Activity,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Droplets,
  ArrowUpRight,
  ArrowDownRight,
  Zap,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const ALERT_TYPE_CONFIG = {
  whale_buy: {
    label: "WHALE BUY",
    icon: ArrowUpRight,
    colorVar: "var(--neon-green)",
    badgeClass: "badge-whale-buy",
  },
  whale_sell: {
    label: "WHALE SELL",
    icon: ArrowDownRight,
    colorVar: "var(--neon-red)",
    badgeClass: "badge-whale-sell",
  },
  volume_spike: {
    label: "VOL SPIKE",
    icon: Zap,
    colorVar: "var(--neon-amber)",
    badgeClass: "",
  },
  liquidity_added: {
    label: "LIQ ADDED",
    icon: Droplets,
    colorVar: "var(--neon-cyan)",
    badgeClass: "",
  },
  liquidity_removed: {
    label: "LIQ REMOVED",
    icon: AlertTriangle,
    colorVar: "var(--neon-red)",
    badgeClass: "badge-whale-sell",
  },
} as const;

type AlertType = keyof typeof ALERT_TYPE_CONFIG;

function WhaleAlertMini({
  symbol,
  chain,
  type,
  amount,
  timestamp,
}: {
  symbol: string;
  chain: string;
  type: string;
  amount: number;
  timestamp: string;
}) {
  const cfg = ALERT_TYPE_CONFIG[type as AlertType] ?? ALERT_TYPE_CONFIG.whale_buy;
  const Icon = cfg.icon;

  return (
    <div
      className="flex items-center gap-2 py-1 px-2 rounded-md transition-colors hover:bg-white/5"
      style={{ borderLeft: `2px solid ${cfg.colorVar}` }}
    >
      <Icon className="h-3 w-3 flex-shrink-0" style={{ color: cfg.colorVar }} />
      <span className="font-mono font-bold text-[11px] text-foreground truncate">{symbol}</span>
      <span
        className="text-[9px] font-mono px-1 py-0.5 rounded flex-shrink-0 font-bold"
        style={{
          color: cfg.colorVar,
          background: `color-mix(in srgb, ${cfg.colorVar} 12%, transparent)`,
          border: `1px solid color-mix(in srgb, ${cfg.colorVar} 25%, transparent)`,
        }}
      >
        {cfg.label}
      </span>
      <span className="text-[10px] font-mono ml-auto flex-shrink-0" style={{ color: cfg.colorVar }}>
        {formatCurrency(amount)}
      </span>
    </div>
  );
}

function WhaleAlertCard({
  count,
  buys,
  sells,
  pulse,
}: {
  count: number;
  buys: number;
  sells: number;
  pulse: boolean;
}) {
  const { data: alerts } = useGetAlerts(
    { limit: 3 },
    { query: { refetchInterval: 10000, queryKey: getGetAlertsQueryKey({ limit: 3 }) } }
  );

  const top3 = alerts?.slice(0, 3) ?? [];

  return (
    <div
      className={cn(
        "glass-card glass-card-hover rounded-xl p-4 fade-in-up flex flex-col gap-2",
        pulse && count > 0 ? "glow-green" : ""
      )}
      style={count > 0 ? { borderColor: "color-mix(in srgb, var(--neon-amber) 20%, transparent)" } : {}}
    >
      {/* Stat row */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="section-label mb-1">Whale Alerts 1h</p>
          <p className="text-2xl font-mono font-bold tracking-tight neon-amber">{count}</p>
          <p className="text-[10px] text-muted-foreground font-mono mt-0.5">{buys}B / {sells}S</p>
        </div>
        <div className="relative flex-shrink-0 p-2.5 rounded-lg" style={{ background: "color-mix(in srgb, var(--neon-amber) 10%, transparent)" }}>
          {pulse && count > 0 && (
            <span className="absolute inset-0 rounded-lg animate-ping opacity-25" style={{ background: "var(--neon-amber)" }} />
          )}
          <AlertTriangle className="h-6 w-6 relative z-10 neon-amber" />
        </div>
      </div>

      {/* Top 3 mini alerts */}
      {top3.length > 0 && (
        <div className="flex flex-col gap-0.5 border-t pt-2" style={{ borderColor: "var(--glass-border)" }}>
          {top3.map((a) => (
            <WhaleAlertMini
              key={a.id}
              symbol={a.tokenSymbol}
              chain={a.chain}
              type={a.type}
              amount={a.amountUsd}
              timestamp={a.timestamp}
            />
          ))}
        </div>
      )}

      {top3.length === 0 && (
        <div className="text-[10px] text-muted-foreground font-mono text-center py-1 border-t" style={{ borderColor: "var(--glass-border)" }}>
          Monitoring...
        </div>
      )}
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: string | number;
  icon: typeof Activity;
  colorClass: string;
  glowClass?: string;
  subValue?: string;
  pulse?: boolean;
}

function StatCard({ label, value, icon: Icon, colorClass, glowClass, subValue, pulse }: StatCardProps) {
  return (
    <div className={cn("glass-card glass-card-hover rounded-xl p-4 flex items-center justify-between gap-3 fade-in-up", glowClass)}>
      <div className="min-w-0">
        <p className="section-label mb-1">{label}</p>
        <p className={cn("text-2xl font-mono font-bold tracking-tight", colorClass)}>
          {value}
        </p>
        {subValue && (
          <p className="text-[10px] text-muted-foreground font-mono mt-0.5">{subValue}</p>
        )}
      </div>
      <div className={cn("relative flex-shrink-0 p-2.5 rounded-lg", colorClass)} style={{ background: "color-mix(in srgb, currentColor 8%, transparent)" }}>
        {pulse && (
          <span className="absolute inset-0 rounded-lg animate-ping opacity-30" style={{ background: "currentColor" }} />
        )}
        <Icon className={cn("h-6 w-6 relative z-10", colorClass)} />
      </div>
    </div>
  );
}

export function StatsHeader() {
  const { data: stats, isLoading } = useGetStats({
    query: {
      refetchInterval: 10000,
      queryKey: getGetStatsQueryKey(),
    },
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-5">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="glass-card rounded-xl p-4">
            <Skeleton className="h-3 w-20 mb-2" />
            <Skeleton className="h-7 w-24" />
          </div>
        ))}
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-5">
      <StatCard
        label="Tracked Tokens"
        value={formatNumber(stats.totalTokensTracked)}
        icon={Activity}
        colorClass="neon-cyan"
      />
      <StatCard
        label="Volume 24h"
        value={formatCurrency(stats.totalVolumeTracked)}
        icon={DollarSign}
        colorClass="neon-cyan"
      />
      <StatCard
        label="Buy Signals"
        value={stats.buySignals}
        icon={TrendingUp}
        colorClass="neon-green"
        glowClass={stats.buySignals > 0 ? "glow-green" : ""}
        pulse={stats.buySignals > 0}
      />
      <StatCard
        label="Sell Signals"
        value={stats.sellSignals}
        icon={TrendingDown}
        colorClass="neon-red"
        glowClass={stats.sellSignals > 0 ? "glow-red" : ""}
      />

      {/* Whale Alerts card — expanded with top 3 alerts */}
      <WhaleAlertCard
        count={stats.whaleAlertsLast1h}
        buys={stats.whaleBuysLast1h}
        sells={stats.whaleSellsLast1h}
        pulse={stats.whaleAlertsLast1h > 0}
      />

      <StatCard
        label="Total Liquidity"
        value={formatCurrency(stats.totalLiquidityTracked)}
        icon={Droplets}
        colorClass="neon-purple"
      />
    </div>
  );
}
