import { useGetSignals, getGetSignalsQueryKey } from "@workspace/api-client-react";
import { formatCurrency, timeAgo } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Zap, Target } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export function ActiveSignals() {
  const { data: signals, isLoading } = useGetSignals({
    query: {
      refetchInterval: 10000,
      queryKey: getGetSignalsQueryKey(),
    }
  });

  return (
    <div className="bg-card border border-card-border rounded-lg flex flex-col h-full">
      <div className="p-4 border-b border-card-border bg-black/20 flex items-center justify-between">
        <h2 className="text-sm font-bold text-foreground flex items-center gap-2 uppercase tracking-wider">
          <Target className="h-4 w-4 text-cyan-400" />
          Active Signals
        </h2>
      </div>
      
      <ScrollArea className="flex-1">
        <div className="p-3 flex flex-col gap-3">
          {isLoading ? (
            [...Array(5)].map((_, i) => (
              <div key={i} className="p-3 rounded-md border border-card-border bg-background/50">
                <Skeleton className="h-5 w-32 mb-2" />
                <Skeleton className="h-4 w-full mb-1" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ))
          ) : signals?.length === 0 ? (
            <div className="text-center p-8 text-muted-foreground font-mono text-sm">
              No active signals.
            </div>
          ) : (
            signals?.map(signal => (
              <div 
                key={`${signal.pairAddress}-${signal.timestamp}`} 
                className="p-3 rounded-md border border-card-border bg-background/30 relative overflow-hidden"
              >
                <div className={`absolute top-0 left-0 w-1 h-full ${signal.signal === 'buy' ? 'bg-[#00ff88]' : 'bg-[#ff3333]'}`} />
                
                <div className="flex justify-between items-start mb-2 pl-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-lg">{signal.tokenSymbol}</span>
                    <Badge variant="outline" className={`font-mono font-bold text-xs ${
                      signal.signal === 'buy' 
                        ? 'bg-[#00ff88]/10 text-[#00ff88] border-[#00ff88]/30' 
                        : 'bg-[#ff3333]/10 text-[#ff3333] border-[#ff3333]/30'
                    }`}>
                      {signal.signal.toUpperCase()}
                    </Badge>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-sm font-bold">{formatCurrency(signal.priceUsd)}</div>
                    <div className="font-mono text-[10px] text-muted-foreground">{timeAgo(signal.timestamp)}</div>
                  </div>
                </div>
                
                <div className="pl-2 mt-2">
                  <div className="flex items-center gap-1 mb-1">
                    <Zap className="h-3 w-3 text-amber-500" />
                    <span className="text-xs font-mono text-muted-foreground">Strength: {signal.strength}/100</span>
                  </div>
                  <ul className="list-disc list-inside text-xs font-mono text-foreground/80 pl-4 space-y-1">
                    {signal.reasons.map((reason, idx) => (
                      <li key={idx}>{reason}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
