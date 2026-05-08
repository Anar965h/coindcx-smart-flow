import { useGetAlerts, getGetAlertsQueryKey } from "@workspace/api-client-react";
import { formatCurrency, timeAgo, cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Droplets,
  Zap,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const ALERT_CONFIG = {
  whale_buy: {
    icon: ArrowUpRight,
    label: "WHALE BUY",
    timeframe: "5m",
    colorVar: "var(--neon-green)",
    emoji: "🐋",
    description: "Large buy order detected",
  },
  whale_sell: {
    icon: ArrowDownRight,
    label: "WHALE SELL",
    timeframe: "5m",
    colorVar: "var(--neon-red)",
    emoji: "🐋",
    description: "Large sell order detected",
  },
  volume_spike: {
    icon: Zap,
    label: "VOL SPIKE",
    timeframe: "5m",
    colorVar: "var(--neon-amber)",
    emoji: "⚡",
    description: "Unusual volume surge",
  },
  liquidity_added: {
    icon: Droplets,
    label: "LIQ ADDED",
    timeframe: "5m",
    colorVar: "var(--neon-cyan)",
    emoji: "💧",
    description: "Liquidity injected",
  },
  liquidity_removed: {
    icon: AlertTriangle,
    label: "LIQ REMOVED",
    timeframe: "5m",
    colorVar: "var(--neon-red)",
    emoji: "⚠️",
    description: "Liquidity pulled out",
  },
} as const;

type AlertType = keyof typeof ALERT_CONFIG;

const CHAIN_COLORS: Record<string, string> = {
  solana: "#9945ff",
  ethereum: "#627eea",
  base: "#0052ff",
};

function ChainBadge({ chain }: { chain: string }) {
  const color = CHAIN_COLORS[chain.toLowerCase()] ?? "#888";
  return (
    <span
      className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded uppercase tracking-wide flex-shrink-0"
      style={{ color, background: `${color}20`, border: `1px solid ${color}40` }}
    >
      {chain}
    </span>
  );
}

function AlertTypeBadge({ type }: { type: string }) {
  const cfg = ALERT_CONFIG[type as AlertType] ?? ALERT_CONFIG.whale_buy;
  return (
    <span
      className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded flex-shrink-0 leading-none"
      style={{
        color: cfg.colorVar,
        background: `color-mix(in srgb, ${cfg.colorVar} 12%, transparent)`,
        border: `1px solid color-mix(in srgb, ${cfg.colorVar} 30%, transparent)`,
      }}
    >
      {cfg.label}
    </span>
  );
}

function AlertCard({
  id,
  tokenSymbol,
  tokenName,
  chain,
  type,
  amountUsd,
  priceUsd,
  timestamp,
  description,
  isNew,
}: {
  id: string;
  tokenSymbol: string;
  tokenName: string;
  chain: string;
  type: string;
  amountUsd: number;
  priceUsd: number;
  timestamp: string;
  description: string;
  isNew?: boolean;
}) {
  const cfg = ALERT_CONFIG[type as AlertType] ?? ALERT_CONFIG.whale_buy;
  const Icon = cfg.icon;
  const isWhale = type === "whale_buy" || type === "whale_sell";

  return (
    <div
      className={cn(
        "rounded-lg overflow-hidden transition-all duration-200 hover:brightness-110 cursor-default",
        isNew && "slide-in"
      )}
      style={{
        borderLeft: `3px solid ${cfg.colorVar}`,
        background: `color-mix(in srgb, ${cfg.colorVar} 5%, var(--glass-bg))`,
        border: `1px solid color-mix(in srgb, ${cfg.colorVar} 10%, var(--glass-border))`,
        borderLeftWidth: "3px",
        borderLeftColor: cfg.colorVar,
      }}
    >
      <div className="p-3">
        {/* Row 1: symbol + badges + time */}
        <div className="flex items-center gap-1.5 mb-2">
          {/* Live pulse for whales */}
          {isWhale && (
            <span className="relative flex h-2 w-2 flex-shrink-0">
              <span
                className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-60"
                style={{ background: cfg.colorVar }}
              />
              <span className="relative inline-flex rounded-full h-2 w-2" style={{ background: cfg.colorVar }} />
            </span>
          )}
          <span className="font-mono font-bold text-sm text-foreground">{tokenSymbol}</span>
          <ChainBadge chain={chain} />
          <AlertTypeBadge type={type} />
          <span className="ml-auto text-[10px] text-muted-foreground font-mono flex-shrink-0">
            {timeAgo(timestamp)}
          </span>
        </div>

        {/* Row 2: token name */}
        <div className="text-[10px] text-muted-foreground font-mono mb-2 truncate">
          {tokenName} &mdash; {cfg.description}
        </div>

        {/* Row 3: metrics grid */}
        <div className="grid grid-cols-3 gap-2 pt-2 border-t" style={{ borderColor: "var(--glass-border)" }}>
          {/* Amount */}
          <div>
            <div className="text-[9px] text-muted-foreground font-mono uppercase tracking-wide mb-0.5">Amount</div>
            <div
              className="font-mono font-bold text-sm leading-none"
              style={{ color: cfg.colorVar }}
            >
              {formatCurrency(amountUsd)}
            </div>
          </div>

          {/* Price */}
          <div>
            <div className="text-[9px] text-muted-foreground font-mono uppercase tracking-wide mb-0.5">Price</div>
            <div className="font-mono text-sm text-foreground leading-none">
              {priceUsd > 0
                ? priceUsd < 0.001
                  ? `$${priceUsd.toExponential(2)}`
                  : `$${priceUsd.toFixed(priceUsd < 1 ? 5 : 4)}`
                : "—"}
            </div>
          </div>

          {/* Timeframe */}
          <div>
            <div className="text-[9px] text-muted-foreground font-mono uppercase tracking-wide mb-0.5">Window</div>
            <div className="font-mono text-sm text-foreground leading-none">{cfg.timeframe}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function WhaleAlerts() {
  const { data: alerts, isLoading } = useGetAlerts(
    { limit: 50 },
    {
      query: {
        refetchInterval: 10000,
        queryKey: getGetAlertsQueryKey({ limit: 50 }),
      },
    }
  );

  return (
    <div className="glass-card rounded-xl flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div
        className="px-4 py-3 border-b flex items-center justify-between"
        style={{ borderColor: "var(--glass-border)" }}
      >
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 neon-green" />
          <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-foreground">
            Live Whale Feed
          </h2>
          {alerts && alerts.length > 0 && (
            <span
              className="text-[10px] font-mono px-1.5 py-0.5 rounded-full"
              style={{
                background: "color-mix(in srgb, var(--neon-green) 12%, transparent)",
                color: "var(--neon-green)",
              }}
            >
              {alerts.length}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[9px] font-mono text-muted-foreground">10s refresh</span>
          <div className="live-dot" />
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-3 flex flex-col gap-2">
          {isLoading ? (
            [...Array(5)].map((_, i) => (
              <div key={i} className="p-3 rounded-lg glass-card">
                <div className="flex items-center gap-2 mb-2">
                  <Skeleton className="h-2 w-2 rounded-full" />
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-4 w-14" />
                  <Skeleton className="h-4 w-14" />
                </div>
                <Skeleton className="h-3 w-full mb-3" />
                <div className="grid grid-cols-3 gap-2">
                  <Skeleton className="h-8" />
                  <Skeleton className="h-8" />
                  <Skeleton className="h-8" />
                </div>
              </div>
            ))
          ) : alerts?.length === 0 ? (
            <div className="text-center p-10 text-muted-foreground">
              <Activity className="h-8 w-8 mx-auto mb-3 opacity-30" />
              <p className="font-mono text-xs">Monitoring for whale activity...</p>
              <p className="font-mono text-[10px] mt-1 opacity-60">$100K+ threshold</p>
            </div>
          ) : (
            alerts?.map((alert, idx) => (
              <AlertCard
                key={alert.id}
                id={alert.id}
                tokenSymbol={alert.tokenSymbol}
                tokenName={alert.tokenName}
                chain={alert.chain}
                type={alert.type}
                amountUsd={alert.amountUsd}
                priceUsd={alert.priceUsd}
                timestamp={alert.timestamp}
                description={alert.description}
                isNew={idx === 0}
              />
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
