import { Router, type IRouter } from "express";
import { dataStore } from "../lib/data-store";

const router: IRouter = Router();

router.get("/smart-money", async (_req, res): Promise<void> => {
  const flow = dataStore.getSmartMoneyFlow();

  const toFlowItem = (t: ReturnType<typeof dataStore.getTokens>[number], direction: "inflow" | "outflow") => ({
    pairAddress: t.pairAddress,
    tokenName: t.name,
    tokenSymbol: t.symbol,
    chain: t.chain,
    priceUsd: t.priceUsd,
    liquidityUsd: t.liquidityUsd,
    liquidityChange5m: t.liquidityChange5m,
    liquidityChange1h: t.liquidityChange1h,
    liquidityChangeAbs: t.liquidityUsd != null && t.liquidityChange5m != null
      ? (t.liquidityUsd * (t.liquidityChange5m / 100))
      : null,
    volumeChange5m: t.volumeSpike ? 50 : null,
    volumeChange1h: null,
    volumeUsd5m: t.volumeUsd5m,
    volumeUsd1h: t.volumeUsd1h,
    whaleActivity: t.whaleActivity,
    direction,
    trendScore: t.trendScore ?? 0,
  });

  res.json({
    rapidGainers: flow.rapidGainers.map((t) => toFlowItem(t, "inflow")),
    rapidLosers: flow.rapidLosers.map((t) => toFlowItem(t, "outflow")),
    topMovers: {
      totalLiquidityAdded: flow.totalLiquidityAdded,
      totalLiquidityRemoved: flow.totalLiquidityRemoved,
      totalWhaleBuys: flow.totalWhaleBuys,
      totalWhaleSells: flow.totalWhaleSells,
      topInflowToken: flow.topInflowToken ? toFlowItem(flow.topInflowToken, "inflow") : undefined,
      topOutflowToken: flow.topOutflowToken ? toFlowItem(flow.topOutflowToken, "outflow") : undefined,
    },
    lastUpdated: new Date().toISOString(),
  });
});

export default router;
