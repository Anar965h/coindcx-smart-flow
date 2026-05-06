import { useState, useEffect, useRef } from "react";
import { useGetTokens, getGetTokensQueryKey } from "@workspace/api-client-react";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Search, Filter } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export function TokenTable() {
  const [chain, setChain] = useState<string>("all");
  const [memeOnly, setMemeOnly] = useState<boolean>(false);
  const [minLiquidity, setMinLiquidity] = useState<string>("");
  const [search, setSearch] = useState("");

  const prevTokensRef = useRef<Record<string, number>>({});
  const [flashingRows, setFlashingRows] = useState<Record<string, boolean>>({});

  const params = {
    chain: chain === "all" ? undefined : chain,
    memeOnly: memeOnly ? true : undefined,
    minLiquidity: minLiquidity ? Number(minLiquidity) : undefined,
  };

  const { data: tokens, isLoading } = useGetTokens(params, {
    query: {
      refetchInterval: 10000,
      queryKey: getGetTokensQueryKey(params),
    }
  });

  useEffect(() => {
    if (!tokens) return;
    
    const newFlashing: Record<string, boolean> = {};
    let hasChanges = false;

    tokens.forEach(token => {
      const prevPrice = prevTokensRef.current[token.pairAddress];
      if (prevPrice !== undefined && prevPrice !== token.priceUsd) {
        newFlashing[token.pairAddress] = true;
        hasChanges = true;
      }
      prevTokensRef.current[token.pairAddress] = token.priceUsd || 0;
    });

    if (hasChanges) {
      setFlashingRows(newFlashing);
      setTimeout(() => {
        setFlashingRows({});
      }, 1000);
    }
  }, [tokens]);

  const filteredTokens = tokens?.filter(t => 
    t.name.toLowerCase().includes(search.toLowerCase()) || 
    t.symbol.toLowerCase().includes(search.toLowerCase()) ||
    t.pairAddress.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="bg-card border border-card-border rounded-lg flex flex-col h-full overflow-hidden">
      <div className="p-4 border-b border-card-border flex flex-col md:flex-row gap-4 items-start md:items-center justify-between bg-black/20">
        <div className="flex items-center gap-2 text-lg font-bold text-foreground">
          <Filter className="h-5 w-5 text-primary" />
          Live Market
        </div>
        
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="relative w-full md:w-48">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search pairs..." 
              className="pl-9 bg-background/50 border-card-border font-mono text-sm"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          
          <Select value={chain} onValueChange={setChain}>
            <SelectTrigger className="w-[120px] bg-background/50 border-card-border">
              <SelectValue placeholder="Chain" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Chains</SelectItem>
              <SelectItem value="solana">Solana</SelectItem>
              <SelectItem value="ethereum">Ethereum</SelectItem>
              <SelectItem value="base">Base</SelectItem>
            </SelectContent>
          </Select>

          <div className="flex items-center gap-2">
            <Input 
              type="number" 
              placeholder="Min Liq" 
              className="w-[100px] bg-background/50 border-card-border font-mono text-sm"
              value={minLiquidity}
              onChange={e => setMinLiquidity(e.target.value)}
            />
          </div>

          <div className="flex items-center space-x-2 bg-background/50 px-3 py-2 rounded-md border border-card-border">
            <Switch id="meme-mode" checked={memeOnly} onCheckedChange={setMemeOnly} />
            <Label htmlFor="meme-mode" className="text-xs font-mono cursor-pointer">Meme Only</Label>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <Table>
          <TableHeader className="sticky top-0 bg-card z-10">
            <TableRow className="border-card-border hover:bg-transparent">
              <TableHead className="font-mono text-xs text-muted-foreground w-[250px]">Coin</TableHead>
              <TableHead className="font-mono text-xs text-muted-foreground text-right">Price</TableHead>
              <TableHead className="font-mono text-xs text-muted-foreground text-right">24h %</TableHead>
              <TableHead className="font-mono text-xs text-muted-foreground text-right">Vol (5m/24h)</TableHead>
              <TableHead className="font-mono text-xs text-muted-foreground text-right">Liquidity</TableHead>
              <TableHead className="font-mono text-xs text-muted-foreground text-center">Whale Activity</TableHead>
              <TableHead className="font-mono text-xs text-muted-foreground text-center">Signal</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [...Array(10)].map((_, i) => (
                <TableRow key={i} className="border-card-border">
                  <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-12 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-24 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-20 mx-auto" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16 mx-auto" /></TableCell>
                </TableRow>
              ))
            ) : filteredTokens?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-32 text-center text-muted-foreground font-mono">
                  No tokens found matching filters.
                </TableCell>
              </TableRow>
            ) : (
              filteredTokens?.map(token => {
                const isPositive = (token.priceChange24h || 0) >= 0;
                return (
                  <TableRow 
                    key={token.pairAddress} 
                    className={`border-card-border hover:bg-white/5 transition-colors ${flashingRows[token.pairAddress] ? 'flash-row' : ''}`}
                  >
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="font-mono font-bold">{token.symbol}</div>
                        <div className="text-xs text-muted-foreground font-mono hidden md:block">{token.chain}</div>
                        {token.isMeme && <Badge variant="outline" className="text-[10px] px-1 py-0 h-4 border-amber-500/30 text-amber-500">MEME</Badge>}
                      </div>
                      <div className="text-[10px] text-muted-foreground font-mono truncate w-32 md:w-48" title={token.pairAddress}>
                        {token.pairAddress}
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono font-medium">
                      {formatCurrency(token.priceUsd)}
                    </TableCell>
                    <TableCell className={`text-right font-mono font-medium ${isPositive ? 'text-[#00ff88]' : 'text-[#ff3333]'}`}>
                      {formatPercent(token.priceChange24h)}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      <div>{formatCurrency(token.volumeUsd5m)}</div>
                      <div className="text-xs text-muted-foreground">{formatCurrency(token.volumeUsd24h)}</div>
                    </TableCell>
                    <TableCell className="text-right font-mono font-medium">
                      {formatCurrency(token.liquidityUsd)}
                    </TableCell>
                    <TableCell className="text-center">
                      {token.whaleActivity === 'whale_buy' && (
                        <Badge className="bg-[#00ff88]/10 text-[#00ff88] border-[#00ff88]/20 terminal-glow-green hover:bg-[#00ff88]/20 font-mono">WHALE BUY</Badge>
                      )}
                      {token.whaleActivity === 'whale_sell' && (
                        <Badge className="bg-[#ff3333]/10 text-[#ff3333] border-[#ff3333]/20 terminal-glow-red hover:bg-[#ff3333]/20 font-mono">WHALE SELL</Badge>
                      )}
                      {token.whaleActivity === 'both' && (
                        <Badge className="bg-[#ffb000]/10 text-[#ffb000] border-[#ffb000]/20 hover:bg-[#ffb000]/20 font-mono">MIXED</Badge>
                      )}
                      {token.whaleActivity === 'none' && (
                        <span className="text-muted-foreground text-xs font-mono">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {token.signal === 'buy' && (
                        <Badge className="bg-[#00ff88] text-black hover:bg-[#00ff88]/90 font-mono font-bold animate-pulse">BUY</Badge>
                      )}
                      {token.signal === 'sell' && (
                        <Badge className="bg-[#ff3333] text-white hover:bg-[#ff3333]/90 font-mono font-bold">SELL</Badge>
                      )}
                      {token.signal === 'neutral' && (
                        <Badge variant="outline" className="text-muted-foreground font-mono border-muted-foreground/30">NEUTRAL</Badge>
                      )}
                      {token.signal === 'none' && (
                        <span className="text-muted-foreground text-xs font-mono">-</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
