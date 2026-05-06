import { useGetStats, getGetStatsQueryKey } from "@workspace/api-client-react";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { Activity, AlertTriangle, TrendingUp, TrendingDown, DollarSign } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function StatsHeader() {
  const { data: stats, isLoading } = useGetStats({
    query: {
      refetchInterval: 10000,
      queryKey: getGetStatsQueryKey(),
    }
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="bg-card border-card-border">
            <CardContent className="p-4">
              <Skeleton className="h-4 w-24 mb-2" />
              <Skeleton className="h-8 w-32" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
      <Card className="bg-card border-card-border">
        <CardContent className="p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground uppercase font-semibold tracking-wider">Tracked Tokens</p>
            <p className="text-2xl font-mono font-bold text-foreground mt-1">
              {formatNumber(stats.totalTokensTracked)}
            </p>
          </div>
          <Activity className="h-8 w-8 text-primary opacity-50" />
        </CardContent>
      </Card>
      
      <Card className="bg-card border-card-border">
        <CardContent className="p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground uppercase font-semibold tracking-wider">Volume (24h)</p>
            <p className="text-2xl font-mono font-bold text-foreground mt-1">
              {formatCurrency(stats.totalVolumeTracked)}
            </p>
          </div>
          <DollarSign className="h-8 w-8 text-cyan-500 opacity-50" />
        </CardContent>
      </Card>

      <Card className="bg-card border-card-border">
        <CardContent className="p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground uppercase font-semibold tracking-wider">Buy Signals</p>
            <p className="text-2xl font-mono font-bold text-[#00ff88] mt-1">
              {stats.buySignals}
            </p>
          </div>
          <TrendingUp className="h-8 w-8 text-[#00ff88] opacity-50" />
        </CardContent>
      </Card>

      <Card className="bg-card border-card-border">
        <CardContent className="p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground uppercase font-semibold tracking-wider">Sell Signals</p>
            <p className="text-2xl font-mono font-bold text-[#ff3333] mt-1">
              {stats.sellSignals}
            </p>
          </div>
          <TrendingDown className="h-8 w-8 text-[#ff3333] opacity-50" />
        </CardContent>
      </Card>

      <Card className="bg-card border-card-border">
        <CardContent className="p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground uppercase font-semibold tracking-wider">Whale Alerts (1h)</p>
            <p className="text-2xl font-mono font-bold text-[#ffb000] mt-1">
              {stats.whaleAlertsLast1h}
            </p>
          </div>
          <AlertTriangle className="h-8 w-8 text-[#ffb000] opacity-50" />
        </CardContent>
      </Card>
    </div>
  );
}
