import { Router, type IRouter } from "express";
import { dataStore } from "../lib/data-store";
import {
  getCachedTickers,
  estimateCoinDCXFlow,
  estimateGlobalFlow,
  deriveSignal,
  getLastFetchMs,
} from "../lib/coindcx";

const router: IRouter = Router();

router.get("/coindcx/overview", (_req, res): void => {
  const tickers = getCachedTickers();
  const allTokens = dataStore.getTokens({ limit: 200 });

  if (tickers.length === 0) {
    res.json({
      gainers: [],
      losers: [],
      flowComparison: [],
      totalListed: 0,
      lastUpdated: new Date().toISOString(),
    });
    return;
  }

  // Build Dexscreener token lookup by symbol (uppercase)
  const dexMap = new Map<string, (typeof allTokens)[0]>();
  for (const t of allTokens) {
    const key = t.symbol.toUpperCase();
    // Keep highest-liquidity token when symbol appears multiple times
    const existing = dexMap.get(key);
    if (!existing || (t.liquidityUsd ?? 0) > (existing.liquidityUsd ?? 0)) {
      dexMap.set(key, t);
    }
  }

  // Sort by 24h change for gainers/losers
  const sorted = [...tickers].sort((a, b) => b.change24h - a.change24h);
  const gainers = sorted.slice(0, 3);
  const losers = [...sorted].reverse().slice(0, 3);

  // Build flow comparison — for each CoinDCX coin, cross-ref global data
  const flowComparison = tickers
    .filter((t) => t.volume24h > 0)
    .map((t) => {
      const dex = dexMap.get(t.symbol.toUpperCase());
      const coinDcxFlowPct = estimateCoinDCXFlow(t);
      const globalFlowPct = dex
        ? estimateGlobalFlow(
            dex.liquidityChange1h,
            dex.priceChange24h,
            dex.volumeSpike
          )
        : null;
      const signal = deriveSignal(coinDcxFlowPct, globalFlowPct);

      return {
        symbol: t.symbol,
        name: dex?.name ?? t.symbol,
        coinDcxFlowPct,
        globalFlowPct,
        coinDcxChange24h: t.change24h,
        coinDcxVolume24h: t.volume24h,
        coinDcxLastPrice: t.lastPriceInr,
        globalLiquidityUsd: dex?.liquidityUsd ?? null,
        globalVolumeUsd24h: dex?.volumeUsd24h ?? null,
        globalPriceChange24h: dex?.priceChange24h ?? null,
        signal,
        listedOnCoinDCX: true,
      };
    })
    // Sort by absolute flow divergence (most interesting first)
    .sort((a, b) => Math.abs(b.coinDcxFlowPct) - Math.abs(a.coinDcxFlowPct))
    .slice(0, 20);

  res.json({
    gainers,
    losers,
    flowComparison,
    totalListed: tickers.length,
    lastUpdated: new Date(getLastFetchMs() || Date.now()).toISOString(),
  });
});

export default router;
