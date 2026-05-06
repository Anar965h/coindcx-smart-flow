import { useGetAlerts, getGetAlertsQueryKey } from "@workspace/api-client-react";
import { formatCurrency, timeAgo } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Activity, AlertTriangle, ArrowDownRight, ArrowUpRight, Droplets } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export function WhaleAlerts() {
  const { data: alerts, isLoading } = useGetAlerts({ limit: 50 }, {
    query: {
      refetchInterval: 10000,
      queryKey: getGetAlertsQueryKey({ limit: 50 }),
    }
  });

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'whale_buy': return <ArrowUpRight className="h-4 w-4 text-[#00ff88]" />;
      case 'whale_sell': return <ArrowDownRight className="h-4 w-4 text-[#ff3333]" />;
      case 'volume_spike': return <Activity className="h-4 w-4 text-[#ffb000]" />;
      case 'liquidity_added': return <Droplets className="h-4 w-4 text-[#00e5ff]" />;
      case 'liquidity_removed': return <AlertTriangle className="h-4 w-4 text-[#ff3333]" />;
      default: return <Activity className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getAlertColor = (type: string) => {
    switch (type) {
      case 'whale_buy': return 'border-l-[#00ff88] bg-[#00ff88]/5';
      case 'whale_sell': return 'border-l-[#ff3333] bg-[#ff3333]/5';
      case 'volume_spike': return 'border-l-[#ffb000] bg-[#ffb000]/5';
      case 'liquidity_added': return 'border-l-[#00e5ff] bg-[#00e5ff]/5';
      case 'liquidity_removed': return 'border-l-[#ff3333] bg-[#ff3333]/5';
      default: return 'border-l-muted-foreground bg-muted/20';
    }
  };

  return (
    <div className="bg-card border border-card-border rounded-lg flex flex-col h-full">
      <div className="p-4 border-b border-card-border bg-black/20 flex items-center justify-between">
        <h2 className="text-sm font-bold text-foreground flex items-center gap-2 uppercase tracking-wider">
          <Activity className="h-4 w-4 text-primary" />
          Live Whale Feed
        </h2>
        <span className="relative flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
        </span>
      </div>
      
      <ScrollArea className="flex-1">
        <div className="p-3 flex flex-col gap-2">
          {isLoading ? (
            [...Array(10)].map((_, i) => (
              <div key={i} className="p-3 rounded-md border border-card-border bg-background/50">
                <div className="flex justify-between mb-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-12" />
                </div>
                <Skeleton className="h-3 w-full mt-2" />
              </div>
            ))
          ) : alerts?.length === 0 ? (
            <div className="text-center p-8 text-muted-foreground font-mono text-sm">
              No recent alerts detected.
            </div>
          ) : (
            alerts?.map(alert => (
              <div 
                key={alert.id} 
                className={`p-3 rounded-r-md border-y border-r border-card-border border-l-2 ${getAlertColor(alert.type)} transition-colors hover:bg-white/5`}
              >
                <div className="flex justify-between items-start mb-1">
                  <div className="flex items-center gap-2">
                    {getAlertIcon(alert.type)}
                    <span className="font-mono font-bold text-sm">{alert.tokenSymbol}</span>
                    <span className="text-[10px] text-muted-foreground font-mono uppercase bg-background px-1 rounded">{alert.chain}</span>
                  </div>
                  <span className="text-xs text-muted-foreground font-mono">{timeAgo(alert.timestamp)}</span>
                </div>
                
                <div className="font-mono text-xs text-foreground/80 mt-1">
                  {alert.description}
                </div>
                
                <div className="flex justify-between mt-2 pt-2 border-t border-card-border/50">
                  <div className="font-mono text-xs">
                    <span className="text-muted-foreground">Amt:</span> <span className="font-bold">{formatCurrency(alert.amountUsd)}</span>
                  </div>
                  <div className="font-mono text-xs">
                    <span className="text-muted-foreground">Px:</span> <span>{formatCurrency(alert.priceUsd)}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
