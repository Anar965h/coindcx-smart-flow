import { useGetAlerts, getGetAlertsQueryKey } from "@workspace/api-client-react";
import { formatCurrency, timeAgo, cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Activity, AlertTriangle, ArrowDownRight, ArrowUpRight, Droplets, Zap } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const ALERT_CONFIG = {
  whale_buy: {
    icon: ArrowUpRight,
    label: "WHALE BUY",
    colorVar: "var(--neon-green)",
    borderClass: "border-l-[var(--neon-green)]",
    bgClass: "bg-[color-mix(in_srgb,var(--neon-green)_4%,transparent)]",
  },
  whale_sell: {
    icon: ArrowDownRight,
    label: "WHALE SELL",
    colorVar: "var(--neon-red)",
    borderClass: "border-l-[var(--neon-red)]",
    bgClass: "bg-[color-mix(in_srgb,var(--neon-red)_4%,transparent)]",
  },
  volume_spike: {
    icon: Zap,
    label: "VOL SPIKE",
    colorVar: "var(--neon-amber)",
    borderClass: "border-l-[var(--neon-amber)]",
    bgClass: "bg-[color-mix(in_srgb,var(--neon-amber)_4%,transparent)]",
  },
  liquidity_added: {
    icon: Droplets,
    label: "LIQ ADDED",
    colorVar: "var(--neon-cyan)",
    borderClass: "border-l-[var(--neon-cyan)]",
    bgClass: "bg-[color-mix(in_srgb,var(--neon-cyan)_4%,transparent)]",
  },
  liquidity_removed: {
    icon: AlertTriangle,
    label: "LIQ REMOVED",
    colorVar: "var(--neon-red)",
    borderClass: "border-l-[var(--neon-red)]",
    bgClass: "bg-[color-mix(in_srgb,var(--neon-red)_4%,transparent)]",
  },
} as const;

type AlertType = keyof typeof ALERT_CONFIG;

export function WhaleAlerts() {
  const { data: alerts, isLoading } = useGetAlerts({ limit: 50 }, {
    query: {
      refetchInterval: 10000,
      queryKey: getGetAlertsQueryKey({ limit: 50 }),
    },
  });

  return (
    <div className="glass-card rounded-xl flex flex-col h-full overflow-hidden">
      <div className="px-4 py-3 border-b border-[var(--glass-border)] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 neon-green" />
          <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-foreground">
            Live Whale Feed
          </h2>
        </div>
        <div className="live-dot" />
      </div>

      <ScrollArea className="flex-1">
        <div className="p-3 flex flex-col gap-1.5">
          {isLoading ? (
            [...Array(8)].map((_, i) => (
              <div key={i} className="p-3 rounded-lg glass-card">
                <div className="flex justify-between mb-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-3 w-10" />
                </div>
                <Skeleton className="h-3 w-full" />
              </div>
            ))
          ) : alerts?.length === 0 ? (
            <div className="text-center p-8 text-muted-foreground font-mono text-xs">
              Monitoring for whale activity...
            </div>
          ) : (
            alerts?.map((alert) => {
              const config = ALERT_CONFIG[alert.type as AlertType] ?? ALERT_CONFIG.whale_buy;
              const Icon = config.icon;
              return (
                <div
                  key={alert.id}
                  className={cn(
                    "p-2.5 rounded-r-lg border-y border-r border-[var(--glass-border)] border-l-2 slide-in transition-all duration-200 hover:bg-white/5",
                    config.borderClass,
                    config.bgClass
                  )}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Icon className="h-3.5 w-3.5 flex-shrink-0" style={{ color: config.colorVar }} />
                      <span className="font-mono font-bold text-sm text-foreground truncate">{alert.tokenSymbol}</span>
                      <span
                        className="text-[9px] font-bold font-mono px-1 py-0 rounded flex-shrink-0"
                        style={{
                          color: config.colorVar,
                          background: `color-mix(in srgb, ${config.colorVar} 12%, transparent)`,
                        }}
                      >
                        {config.label}
                      </span>
                      <span className="text-[9px] text-muted-foreground font-mono bg-background/50 px-1 rounded flex-shrink-0">
                        {alert.chain}
                      </span>
                    </div>
                    <span className="text-[10px] text-muted-foreground font-mono flex-shrink-0">{timeAgo(alert.timestamp)}</span>
                  </div>

                  <div className="font-mono text-[10px] text-foreground/70 mb-1.5 leading-relaxed">
                    {alert.description}
                  </div>

                  <div className="flex gap-3 pt-1.5 border-t border-[var(--glass-border)]">
                    <div className="font-mono text-[10px]">
                      <span className="text-muted-foreground">Amt: </span>
                      <span className="font-bold" style={{ color: config.colorVar }}>
                        {formatCurrency(alert.amountUsd)}
                      </span>
                    </div>
                    <div className="font-mono text-[10px]">
                      <span className="text-muted-foreground">Price: </span>
                      <span className="text-foreground">{formatCurrency(alert.priceUsd)}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
