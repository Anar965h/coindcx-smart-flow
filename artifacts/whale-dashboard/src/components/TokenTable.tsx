import { useState, useEffect, useRef } from "react";
import { useGetTokens, getGetTokensQueryKey } from "@workspace/api-client-react";
import { formatCurrency, formatPercent, cn } from "@/lib/utils";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Search, Filter, ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

function PriceChangeBadge({ value }: { value: number | null }) {
  if (value == null) return <span className="text-muted-foreground text-xs font-mono">-</span>;
  const pos = value >= 0;
  const Icon = pos ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn("flex items-center justify-end gap-0.5 font-mono font-semibold text-sm", pos ? "neon-green" : "neon-red")}>
      <Icon className="h-3 w-3" />
      {Math.abs(value).toFixed(2)}%
    </span>
  );
}

function SignalBadge({ signal }: { signal: string }) {
  if (signal === "buy") return (
    <span className="badge-buy px-2 py-0.5 rounded-md text-[11px] font-mono animate-pulse inline-block">BUY</span>
  );
  if (signal === "sell") return (
    <span className="badge-sell px-2 py-0.5 rounded-md text-[11px] font-mono inline-block">SELL</span>
  );
  if (signal === "neutral") return (
    <span className="text-[10px] font-mono text-muted-foreground border border-muted-foreground/20 px-1.5 py-0.5 rounded">NEUTRAL</span>
  );
  return <Minus className="h-3 w-3 text-muted-foreground/40 mx-auto" />;
}

function WhaleActivityBadge({ activity }: { activity: string }) {
  if (activity === "whale_buy") return (
    <span className="badge-whale-buy px-2 py-0.5 rounded text-[10px] font-mono font-bold">🐋 BUY</span>
  );
  if (activity === "whale_sell") return (
    <span className="badge-whale-sell px-2 py-0.5 rounded text-[10px] font-mono font-bold">🐋 SELL</span>
  );
  if (activity === "both") return (
    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded" style={{ background: "color-mix(in srgb, var(--neon-amber) 12%, transparent)", color: "var(--neon-amber)", border: "1px solid color-mix(in srgb, var(--neon-amber) 25%, transparent)" }}>🐋 MIXED</span>
  );
  return <Minus className="h-3 w-3 text-muted-foreground/30 mx-auto" />;
}

export function TokenTable() {
  const [chain, setChain] = useState<string>("all");
  const [memeOnly, setMemeOnly] = useState<boolean>(false);
  const [minLiquidity, setMinLiquidity] = useState<string>("");
  const [search, setSearch] = useState("");

  const prevTokensRef = useRef<Record<string, number>>({});
  const [flashingRows, setFlashingRows] = useState<Record<string, "up" | "down">>({});

  const params = {
    chain: chain === "all" ? undefined : chain,
    memeOnly: memeOnly ? true : undefined,
    minLiquidity: minLiquidity ? Number(minLiquidity) : undefined,
    limit: 20,
  };

  const { data: tokens, isLoading } = useGetTokens(params, {
    query: {
      refetchInterval: 10000,
      queryKey: getGetTokensQueryKey(params),
    },
  });

  useEffect(() => {
    if (!tokens) return;
    const newFlashing: Record<string, "up" | "down"> = {};
    let hasChanges = false;
    tokens.forEach((token) => {
      const prev = prevTokensRef.current[token.pairAddress];
      if (prev !== undefined && token.priceUsd != null && prev !== token.priceUsd) {
        newFlashing[token.pairAddress] = token.priceUsd > prev ? "up" : "down";
        hasChanges = true;
      }
      prevTokensRef.current[token.pairAddress] = token.priceUsd ?? 0;
    });
    if (hasChanges) {
      setFlashingRows(newFlashing);
      setTimeout(() => setFlashingRows({}), 1000);
    }
  }, [tokens]);

  const filteredTokens = tokens?.filter(
    (t) =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.symbol.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="glass-card rounded-xl flex flex-col h-full overflow-hidden">
      {/* Toolbar */}
      <div className="px-4 py-3 border-b border-[var(--glass-border)] flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 neon-cyan" />
          <span className="text-sm font-bold text-foreground font-mono tracking-wide">Top 20 Live Market</span>
          <div className="live-dot ml-1" />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search..."
              className="pl-8 h-8 w-36 bg-background/50 border-[var(--glass-border)] font-mono text-xs"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <Select value={chain} onValueChange={setChain}>
            <SelectTrigger className="h-8 w-[110px] bg-background/50 border-[var(--glass-border)] text-xs font-mono">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Chains</SelectItem>
              <SelectItem value="solana">Solana</SelectItem>
              <SelectItem value="ethereum">Ethereum</SelectItem>
              <SelectItem value="base">Base</SelectItem>
            </SelectContent>
          </Select>

          <Input
            type="number"
            placeholder="Min Liq $"
            className="h-8 w-[90px] bg-background/50 border-[var(--glass-border)] font-mono text-xs"
            value={minLiquidity}
            onChange={(e) => setMinLiquidity(e.target.value)}
          />

          <div className="flex items-center space-x-2 bg-background/50 px-2.5 py-1.5 rounded-md border border-[var(--glass-border)]">
            <Switch id="meme-mode" checked={memeOnly} onCheckedChange={setMemeOnly} />
            <Label htmlFor="meme-mode" className="text-[11px] font-mono cursor-pointer text-muted-foreground">Meme Only</Label>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-[hsl(var(--card))]">
            <TableRow className="border-b border-[var(--glass-border)] hover:bg-transparent">
              <TableHead className="section-label w-[220px] pl-4">Coin</TableHead>
              <TableHead className="section-label text-right">Price</TableHead>
              <TableHead className="section-label text-right">5m %</TableHead>
              <TableHead className="section-label text-right">24h %</TableHead>
              <TableHead className="section-label text-right">Vol 5m</TableHead>
              <TableHead className="section-label text-right">Liquidity</TableHead>
              <TableHead className="section-label text-center">Whale</TableHead>
              <TableHead className="section-label text-center">Signal</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [...Array(12)].map((_, i) => (
                <TableRow key={i} className="border-b border-[var(--glass-border)]">
                  <TableCell className="pl-4"><Skeleton className="h-5 w-28" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-12 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-12 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-18 mx-auto" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-12 mx-auto" /></TableCell>
                </TableRow>
              ))
            ) : filteredTokens?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-32 text-center text-muted-foreground font-mono text-sm">
                  No tokens match your filters.
                </TableCell>
              </TableRow>
            ) : (
              filteredTokens?.map((token) => {
                const flash = flashingRows[token.pairAddress];
                return (
                  <TableRow
                    key={token.pairAddress}
                    className={cn(
                      "terminal-row",
                      flash === "up" && "flash-row-up",
                      flash === "down" && "flash-row-down",
                      token.signal === "buy" && "bg-[color-mix(in_srgb,var(--neon-green)_2%,transparent)]",
                      token.signal === "sell" && "bg-[color-mix(in_srgb,var(--neon-red)_2%,transparent)]",
                    )}
                  >
                    <TableCell className="pl-4">
                      <div className="flex items-center gap-2">
                        {token.whaleActivity !== "none" && (
                          <div className="w-1.5 h-8 rounded-full flex-shrink-0" style={{
                            background: token.whaleActivity === "whale_buy"
                              ? "var(--neon-green)"
                              : token.whaleActivity === "whale_sell"
                              ? "var(--neon-red)"
                              : "var(--neon-amber)"
                          }} />
                        )}
                        {token.whaleActivity === "none" && <div className="w-1.5" />}
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-sm text-foreground">{token.symbol}</span>
                            <span className="text-[9px] text-muted-foreground font-mono">{token.chain}</span>
                            {token.isMeme && (
                              <span className="badge-meme text-[9px] px-1 py-0 rounded font-mono leading-4">MEME</span>
                            )}
                            {token.volumeSpike && (
                              <span className="text-[9px] font-mono" style={{ color: "var(--neon-amber)" }}>⚡</span>
                            )}
                          </div>
                          <div className="text-[10px] text-muted-foreground font-mono truncate max-w-[130px]">{token.name}</div>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="text-right font-mono text-sm font-medium">
                      {token.priceUsd != null ? (
                        token.priceUsd < 0.001
                          ? `$${token.priceUsd.toExponential(2)}`
                          : `$${token.priceUsd.toFixed(token.priceUsd < 1 ? 5 : 2)}`
                      ) : "-"}
                    </TableCell>

                    <TableCell className="text-right">
                      <PriceChangeBadge value={token.priceChange5m} />
                    </TableCell>

                    <TableCell className="text-right">
                      <PriceChangeBadge value={token.priceChange24h} />
                    </TableCell>

                    <TableCell className="text-right font-mono text-sm">
                      {formatCurrency(token.volumeUsd5m)}
                    </TableCell>

                    <TableCell className="text-right font-mono text-sm">
                      <div>{formatCurrency(token.liquidityUsd)}</div>
                      {token.liquidityChange5m != null && Math.abs(token.liquidityChange5m) > 1 && (
                        <div className={cn("text-[10px] font-mono", token.liquidityChange5m > 0 ? "neon-green" : "neon-red")}>
                          {token.liquidityChange5m > 0 ? "▲" : "▼"} {Math.abs(token.liquidityChange5m).toFixed(1)}%
                        </div>
                      )}
                    </TableCell>

                    <TableCell className="text-center">
                      <WhaleActivityBadge activity={token.whaleActivity} />
                    </TableCell>

                    <TableCell className="text-center">
                      <SignalBadge signal={token.signal} />
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {filteredTokens && (
        <div className="px-4 py-2 border-t border-[var(--glass-border)] flex items-center justify-between">
          <span className="text-[10px] text-muted-foreground font-mono">
            Showing {filteredTokens.length} top trending tokens
          </span>
          <span className="text-[10px] text-muted-foreground font-mono">Sorted by trend score ↓</span>
        </div>
      )}
    </div>
  );
}
