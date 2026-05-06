import { useGetStats, getGetStatsQueryKey } from "@workspace/api-client-react";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { Activity, AlertTriangle, TrendingUp, TrendingDown, DollarSign, Droplets } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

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
      <div className={cn("relative flex-shrink-0 p-2.5 rounded-lg", `bg-[color-mix(in_srgb,currentColor_8%,transparent)]`, colorClass)}>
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
      <StatCard
        label="Whale Alerts 1h"
        value={stats.whaleAlertsLast1h}
        icon={AlertTriangle}
        colorClass="neon-amber"
        subValue={`${stats.whaleBuysLast1h}B / ${stats.whaleSellsLast1h}S`}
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
