import { useGetSignals, getGetSignalsQueryKey } from "@workspace/api-client-react";
import { formatCurrency, timeAgo, cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Target, Zap } from "lucide-react";

function StrengthBar({ value }: { value: number }) {
  const color = value >= 70 ? "var(--neon-green)" : value >= 40 ? "var(--neon-amber)" : "var(--neon-red)";
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1 rounded-full bg-muted overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${value}%`, background: color }}
        />
      </div>
      <span className="text-[10px] font-mono" style={{ color }}>{value}</span>
    </div>
  );
}

export function ActiveSignals() {
  const { data: signals, isLoading } = useGetSignals({
    query: {
      refetchInterval: 10000,
      queryKey: getGetSignalsQueryKey(),
    },
  });

  return (
    <div className="glass-card rounded-xl flex flex-col h-full overflow-hidden">
      <div className="px-4 py-3 border-b border-[var(--glass-border)] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Target className="h-4 w-4 neon-cyan" />
          <h2 className="text-sm font-bold font-mono uppercase tracking-wider text-foreground">
            Active Signals
          </h2>
          {signals && signals.length > 0 && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full" style={{
              background: "color-mix(in srgb, var(--neon-cyan) 12%, transparent)",
              color: "var(--neon-cyan)",
            }}>
              {signals.length}
            </span>
          )}
        </div>
        <div className="live-dot" />
      </div>

      <ScrollArea className="flex-1">
        <div className="p-3 flex flex-col gap-2">
          {isLoading ? (
            [...Array(4)].map((_, i) => (
              <div key={i} className="p-3 rounded-lg glass-card">
                <Skeleton className="h-5 w-28 mb-2" />
                <Skeleton className="h-3 w-full mb-1" />
                <Skeleton className="h-3 w-3/4" />
              </div>
            ))
          ) : signals?.length === 0 ? (
            <div className="text-center p-8 text-muted-foreground font-mono text-xs">
              No active signals
            </div>
          ) : (
            signals?.map((signal) => {
              const isBuy = signal.signal === "buy";
              const colorVar = isBuy ? "var(--neon-green)" : "var(--neon-red)";
              return (
                <div
                  key={`${signal.pairAddress}-${signal.timestamp}`}
                  className={cn(
                    "p-3 rounded-lg border-l-2 glass-card relative overflow-hidden fade-in-up",
                  )}
                  style={{
                    borderLeftColor: colorVar,
                    background: `color-mix(in srgb, ${colorVar} 4%, var(--glass-bg))`,
                  }}
                >
                  {/* Header */}
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-base text-foreground">{signal.tokenSymbol}</span>
                      <span
                        className={cn(
                          "text-[11px] font-bold font-mono px-2 py-0.5 rounded-md",
                          isBuy ? "badge-buy" : "badge-sell",
                          isBuy && "animate-pulse"
                        )}
                      >
                        {signal.signal.toUpperCase()}
                      </span>
                      <span className="text-[9px] text-muted-foreground font-mono">{signal.chain}</span>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-sm font-bold text-foreground">
                        {signal.priceUsd != null
                          ? signal.priceUsd < 0.001
                            ? `$${signal.priceUsd.toExponential(2)}`
                            : `$${signal.priceUsd.toFixed(5)}`
                          : "-"}
                      </div>
                      <div className="font-mono text-[10px] text-muted-foreground">{timeAgo(signal.timestamp)}</div>
                    </div>
                  </div>

                  {/* Strength */}
                  <div className="flex items-center gap-1.5 mb-2">
                    <Zap className="h-3 w-3" style={{ color: "var(--neon-amber)" }} />
                    <span className="text-[10px] font-mono text-muted-foreground">Strength</span>
                    <div className="flex-1">
                      <StrengthBar value={signal.strength} />
                    </div>
                  </div>

                  {/* Reasons */}
                  <div className="space-y-0.5">
                    {signal.reasons.map((reason, idx) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <span className="text-[10px]" style={{ color: colorVar }}>▸</span>
                        <span className="text-[10px] font-mono text-foreground/75">{reason}</span>
                      </div>
                    ))}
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
