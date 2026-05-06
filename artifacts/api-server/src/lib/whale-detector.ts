import { TrackedToken, WhaleAlert } from "./data-store";
import { randomUUID } from "crypto";

const WHALE_BUY_THRESHOLD = 100_000;
const WHALE_SELL_THRESHOLD = 100_000;
const VOLUME_SPIKE_MULTIPLIER = 1.5;

interface DexPair {
  chainId: string;
  pairAddress: string;
  baseToken: { name: string; symbol: string };
  volume?: { m5?: number; h1?: number; h24?: number };
  liquidity?: { usd?: number };
  priceUsd?: string;
  priceChange?: { m5?: number; h1?: number; h24?: number };
  txns?: { m5?: { buys?: number; sells?: number }; h1?: { buys?: number; sells?: number } };
}

interface WhaleDetectionResult {
  whaleActivity: "none" | "whale_buy" | "whale_sell" | "both";
  signal: "none" | "buy" | "sell" | "neutral";
  signalStrength: number | null;
  signalReasons: string[];
  alerts: WhaleAlert[];
  buyVolume: number | null;
  sellVolume: number | null;
}

function estimateBuySellVolumes(pair: DexPair): { buyVol: number; sellVol: number } {
  const txns5m = pair.txns?.m5;
  const vol5m = pair.volume?.m5 ?? 0;

  if (!txns5m || (txns5m.buys === 0 && txns5m.sells === 0)) {
    return { buyVol: vol5m * 0.5, sellVol: vol5m * 0.5 };
  }

  const totalTxns = (txns5m.buys ?? 0) + (txns5m.sells ?? 0);
  if (totalTxns === 0) return { buyVol: vol5m * 0.5, sellVol: vol5m * 0.5 };

  const buyRatio = (txns5m.buys ?? 0) / totalTxns;
  return {
    buyVol: vol5m * buyRatio,
    sellVol: vol5m * (1 - buyRatio),
  };
}

export function detectWhaleActivity(token: TrackedToken, pair: DexPair): WhaleDetectionResult {
  const alerts: WhaleAlert[] = [];
  const signalReasons: string[] = [];
  let hasWhaleBuy = false;
  let hasWhaleSell = false;

  const { buyVol, sellVol } = estimateBuySellVolumes(pair);
  const priceUsd = pair.priceUsd ? parseFloat(pair.priceUsd) : 0;
  const liquidityUsd = pair.liquidity?.usd ?? 0;
  const priceChange5m = pair.priceChange?.m5 ?? 0;
  const priceChange24h = pair.priceChange?.h24 ?? 0;
  const vol5m = pair.volume?.m5 ?? 0;

  if (buyVol >= WHALE_BUY_THRESHOLD) {
    hasWhaleBuy = true;
    alerts.push({
      id: randomUUID(),
      pairAddress: token.pairAddress,
      tokenName: token.name,
      tokenSymbol: token.symbol,
      chain: token.chain,
      type: "whale_buy",
      amountUsd: buyVol,
      priceUsd,
      timestamp: new Date().toISOString(),
      description: `Whale BUY detected: $${formatAmount(buyVol)} in ${token.symbol} on ${token.chain}`,
    });
  }

  if (sellVol >= WHALE_SELL_THRESHOLD) {
    hasWhaleSell = true;
    alerts.push({
      id: randomUUID(),
      pairAddress: token.pairAddress,
      tokenName: token.name,
      tokenSymbol: token.symbol,
      chain: token.chain,
      type: "whale_sell",
      amountUsd: sellVol,
      priceUsd,
      timestamp: new Date().toISOString(),
      description: `Whale SELL detected: $${formatAmount(sellVol)} in ${token.symbol} on ${token.chain}`,
    });
  }

  if (token.volumeSpike && vol5m >= 10000) {
    alerts.push({
      id: randomUUID(),
      pairAddress: token.pairAddress,
      tokenName: token.name,
      tokenSymbol: token.symbol,
      chain: token.chain,
      type: "volume_spike",
      amountUsd: vol5m,
      priceUsd,
      timestamp: new Date().toISOString(),
      description: `Volume spike in ${token.symbol}: $${formatAmount(vol5m)} in last 5m`,
    });
  }

  if (token.liquidityChange !== null && token.liquidityChange > 20) {
    alerts.push({
      id: randomUUID(),
      pairAddress: token.pairAddress,
      tokenName: token.name,
      tokenSymbol: token.symbol,
      chain: token.chain,
      type: "liquidity_added",
      amountUsd: liquidityUsd,
      priceUsd,
      timestamp: new Date().toISOString(),
      description: `Liquidity added to ${token.symbol}: +${token.liquidityChange.toFixed(1)}%`,
    });
  }

  if (token.liquidityChange !== null && token.liquidityChange < -20) {
    alerts.push({
      id: randomUUID(),
      pairAddress: token.pairAddress,
      tokenName: token.name,
      tokenSymbol: token.symbol,
      chain: token.chain,
      type: "liquidity_removed",
      amountUsd: liquidityUsd,
      priceUsd,
      timestamp: new Date().toISOString(),
      description: `Liquidity removed from ${token.symbol}: ${token.liquidityChange.toFixed(1)}%`,
    });
  }

  let signal: "none" | "buy" | "sell" | "neutral" = "none";
  let signalStrength = 0;

  const liquidityStable = token.liquidityChange === null || Math.abs(token.liquidityChange) < 15;
  const liquidityRemoving = token.liquidityChange !== null && token.liquidityChange < -15;
  const priceDropping = priceChange5m < -5 || priceChange24h < -20;
  const volumeIncreasing = token.volumeSpike;

  if (hasWhaleBuy && !hasWhaleSell && liquidityStable && (volumeIncreasing || buyVol > sellVol)) {
    signal = "buy";
    signalStrength = Math.min(100, 40 + (buyVol / WHALE_BUY_THRESHOLD) * 20);
    signalReasons.push("Whale buy detected");
    if (buyVol > sellVol) signalReasons.push("Buy volume > sell volume");
    if (liquidityStable) signalReasons.push("Liquidity stable");
    if (volumeIncreasing) signalReasons.push("Volume spike detected");
  } else if (hasWhaleSell || liquidityRemoving || priceDropping) {
    signal = "sell";
    signalStrength = 40;
    if (hasWhaleSell) {
      signalStrength += Math.min(40, (sellVol / WHALE_SELL_THRESHOLD) * 20);
      signalReasons.push("Whale sell detected");
    }
    if (liquidityRemoving) {
      signalStrength += 20;
      signalReasons.push("Liquidity being removed");
    }
    if (priceDropping) {
      signalStrength += 20;
      signalReasons.push("Price dropping rapidly");
    }
    signalStrength = Math.min(100, signalStrength);
  } else if (hasWhaleBuy || volumeIncreasing) {
    signal = "neutral";
    signalStrength = 30;
    if (hasWhaleBuy) signalReasons.push("Whale activity detected");
    if (volumeIncreasing) signalReasons.push("Volume spike");
  }

  let whaleActivity: "none" | "whale_buy" | "whale_sell" | "both" = "none";
  if (hasWhaleBuy && hasWhaleSell) whaleActivity = "both";
  else if (hasWhaleBuy) whaleActivity = "whale_buy";
  else if (hasWhaleSell) whaleActivity = "whale_sell";

  return {
    whaleActivity,
    signal,
    signalStrength: signalStrength > 0 ? signalStrength : null,
    signalReasons,
    alerts,
    buyVolume: buyVol > 0 ? buyVol : null,
    sellVolume: sellVol > 0 ? sellVol : null,
  };
}

function formatAmount(amount: number): string {
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(2)}M`;
  if (amount >= 1_000) return `${(amount / 1_000).toFixed(1)}K`;
  return amount.toFixed(2);
}
