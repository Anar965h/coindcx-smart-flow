import { logger } from "./logger";
import { dataStore, TrackedToken, WhaleAlert } from "./data-store";
import { detectWhaleActivity } from "./whale-detector";
import { sendTelegramAlert } from "./telegram";

const DEXSCREENER_BASE = "https://api.dexscreener.com";

const MEME_KEYWORDS = [
  "pepe", "doge", "shib", "floki", "meme", "inu", "moon", "elon", "pump",
  "bonk", "wif", "bome", "myro", "popcat", "cat", "frog", "ape", "chad",
  "wojak", "cope", "snek", "brett", "toshi", "mog", "neiro", "turbo",
  "hamster", "rat", "duck", "goat", "bat", "pnut", "baby", "gme",
  "safe", "rocket", "diamond", "hands", "yolo", "fun", "wow", "goreng",
  "trump", "biden", "based", "cope", "wagmi", "ngmi", "fomo", "rekt",
];

function isMemeToken(name: string, symbol: string): boolean {
  const combined = `${name} ${symbol}`.toLowerCase();
  return MEME_KEYWORDS.some((kw) => combined.includes(kw));
}

async function fetchWithTimeout(url: string, timeoutMs = 10000): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    clearTimeout(id);
    return res;
  } catch (err) {
    clearTimeout(id);
    throw err;
  }
}

export interface DexPair {
  chainId: string;
  dexId: string;
  pairAddress: string;
  baseToken: { address: string; name: string; symbol: string };
  quoteToken: { symbol: string };
  priceUsd?: string;
  priceChange?: { m5?: number; h1?: number; h6?: number; h24?: number };
  volume?: { m5?: number; h1?: number; h6?: number; h24?: number };
  liquidity?: { usd?: number };
  marketCap?: number;
  fdv?: number;
  txns?: {
    m5?: { buys?: number; sells?: number };
    h1?: { buys?: number; sells?: number };
  };
}

interface BoostToken {
  chainId: string;
  tokenAddress: string;
}

async function fetchBoostTokenPairs(): Promise<DexPair[]> {
  try {
    const res = await fetchWithTimeout(`${DEXSCREENER_BASE}/token-boosts/top/v1`);
    if (!res.ok) return [];
    const boosts = (await res.json()) as BoostToken[];
    if (!Array.isArray(boosts)) return [];

    const topBoosts = boosts
      .filter((b) => b.tokenAddress)
      .slice(0, 15);

    const pairs: DexPair[] = [];
    await Promise.allSettled(
      topBoosts.map(async (b) => {
        try {
          const r = await fetchWithTimeout(
            `${DEXSCREENER_BASE}/latest/dex/tokens/${b.tokenAddress}`
          );
          if (!r.ok) return;
          const data = (await r.json()) as { pairs?: DexPair[] };
          if (data.pairs) pairs.push(...data.pairs.slice(0, 2));
        } catch (err) {
          logger.warn({ err, token: b.tokenAddress }, "Failed to fetch boost token pairs");
        }
      })
    );
    return pairs;
  } catch (err) {
    logger.warn({ err }, "Failed to fetch token boosts");
    return [];
  }
}

async function fetchSearchPairs(query: string, chain?: string): Promise<DexPair[]> {
  try {
    const res = await fetchWithTimeout(
      `${DEXSCREENER_BASE}/latest/dex/search?q=${encodeURIComponent(query)}`
    );
    if (!res.ok) return [];
    const data = (await res.json()) as { pairs?: DexPair[] };
    if (!data.pairs) return [];
    return data.pairs.filter((p) => {
      const chainMatch = !chain || p.chainId === chain;
      const minLiq = (p.liquidity?.usd ?? 0) > 3000;
      const minVol = (p.volume?.h24 ?? 0) > 500;
      return chainMatch && minLiq && minVol;
    });
  } catch (err) {
    logger.warn({ err, query }, "Failed to fetch search pairs");
    return [];
  }
}

function computeTrendScore(pair: DexPair, prevVol5m?: number): number {
  let score = 0;
  const vol5m = pair.volume?.m5 ?? 0;
  const vol24h = pair.volume?.h24 ?? 0;
  const liq = pair.liquidity?.usd ?? 0;
  const priceChange1h = pair.priceChange?.h1 ?? 0;
  const buys5m = pair.txns?.m5?.buys ?? 0;
  const sells5m = pair.txns?.m5?.sells ?? 0;

  // Volume spike bonus
  if (prevVol5m && prevVol5m > 0 && vol5m > prevVol5m * 2) score += 30;
  else if (prevVol5m && prevVol5m > 0 && vol5m > prevVol5m * 1.5) score += 15;

  // Buy pressure
  const totalTxns = buys5m + sells5m;
  if (totalTxns > 0) {
    const buyRatio = buys5m / totalTxns;
    score += buyRatio * 20;
  }

  // Price momentum
  if (priceChange1h > 10) score += 20;
  else if (priceChange1h > 5) score += 10;
  else if (priceChange1h > 0) score += 5;
  else if (priceChange1h < -20) score -= 10;

  // Volume quality (5m vs 24h)
  if (vol24h > 0) {
    const volRatio = (vol5m * 288) / vol24h; // annualized 5m to 24h
    if (volRatio > 3) score += 20;
    else if (volRatio > 1.5) score += 10;
  }

  // Liquidity score (higher liq = more trustworthy)
  if (liq > 500_000) score += 15;
  else if (liq > 100_000) score += 10;
  else if (liq > 50_000) score += 5;

  return Math.max(0, Math.min(100, score));
}

function isActiveToken(pair: DexPair): boolean {
  const vol5m = pair.volume?.m5 ?? 0;
  const vol1h = pair.volume?.h1 ?? 0;
  const liq = pair.liquidity?.usd ?? 0;
  const buys5m = pair.txns?.m5?.buys ?? 0;
  const sells5m = pair.txns?.m5?.sells ?? 0;

  // Must have some activity
  return (
    (vol5m > 0 || vol1h > 0) &&
    liq > 1000 &&
    buys5m + sells5m >= 0
  );
}

function pairToToken(pair: DexPair): TrackedToken {
  const vol5m = pair.volume?.m5 ?? 0;
  const prevVol = dataStore.getPrevVolume5m(pair.pairAddress) ?? vol5m;
  const volumeSpike = prevVol > 0 && vol5m > prevVol * 1.5;

  const prevLiqUsd = dataStore.getPrevLiquidity(pair.pairAddress);
  const liquidityUsd = pair.liquidity?.usd ?? null;
  const liquidityChange5m =
    prevLiqUsd != null && liquidityUsd != null && prevLiqUsd > 0
      ? ((liquidityUsd - prevLiqUsd) / prevLiqUsd) * 100
      : null;

  // For 1h liquidity change, use history
  const history = dataStore.getLiquidityHistory(pair.pairAddress);
  let liquidityChange1h: number | null = null;
  if (history.length >= 2 && liquidityUsd != null) {
    const oneHourAgo = Date.now() - 60 * 60 * 1000;
    const oldSnapshot = history.find((h) => h.timestamp <= oneHourAgo + 5 * 60 * 1000);
    if (oldSnapshot && oldSnapshot.liquidityUsd > 0) {
      liquidityChange1h = ((liquidityUsd - oldSnapshot.liquidityUsd) / oldSnapshot.liquidityUsd) * 100;
    }
  }

  const trendScore = computeTrendScore(pair, prevVol);

  return {
    pairAddress: pair.pairAddress,
    name: pair.baseToken.name,
    symbol: pair.baseToken.symbol,
    chain: pair.chainId,
    priceUsd: pair.priceUsd ? parseFloat(pair.priceUsd) : null,
    priceChange5m: pair.priceChange?.m5 ?? null,
    priceChange1h: pair.priceChange?.h1 ?? null,
    priceChange24h: pair.priceChange?.h24 ?? null,
    volumeUsd5m: vol5m,
    volumeUsd1h: pair.volume?.h1 ?? null,
    volumeUsd6h: pair.volume?.h6 ?? null,
    volumeUsd24h: pair.volume?.h24 ?? null,
    liquidityUsd,
    liquidityChange5m,
    liquidityChange1h,
    marketCap: pair.marketCap ?? pair.fdv ?? null,
    buyVolume5m: null,
    sellVolume5m: null,
    buys5m: pair.txns?.m5?.buys ?? null,
    sells5m: pair.txns?.m5?.sells ?? null,
    buys1h: pair.txns?.h1?.buys ?? null,
    sells1h: pair.txns?.h1?.sells ?? null,
    volumeSpike,
    trendScore,
    whaleActivity: "none",
    signal: "none",
    signalStrength: null,
    isMeme: isMemeToken(pair.baseToken.name, pair.baseToken.symbol),
    isActive: isActiveToken(pair),
    lastUpdated: new Date().toISOString(),
  };
}

const SEARCH_QUERIES = [
  { q: "bonk", chain: "solana" },
  { q: "wif", chain: "solana" },
  { q: "pepe", chain: "solana" },
  { q: "meme", chain: "solana" },
  { q: "cat", chain: "solana" },
  { q: "dog", chain: "solana" },
  { q: "pepe", chain: "ethereum" },
  { q: "meme", chain: "ethereum" },
  { q: "meme", chain: "base" },
  { q: "brett", chain: "base" },
];

export async function refreshTokenData(): Promise<void> {
  logger.info("Refreshing token data from Dexscreener");

  try {
    const [boostPairs, ...searchResults] = await Promise.all([
      fetchBoostTokenPairs(),
      ...SEARCH_QUERIES.map(({ q, chain }) => fetchSearchPairs(q, chain)),
    ]);

    const allPairs = [...boostPairs, ...searchResults.flat()];

    const seen = new Set<string>();
    const uniquePairs = allPairs.filter((p) => {
      if (seen.has(p.pairAddress)) return false;
      seen.add(p.pairAddress);
      return true;
    });

    logger.info({ raw: uniquePairs.length }, "Raw pairs fetched");

    const tokens: TrackedToken[] = [];
    const newAlerts: WhaleAlert[] = [];

    for (const pair of uniquePairs) {
      const token = pairToToken(pair);

      const whaleResult = detectWhaleActivity(token, pair);
      token.whaleActivity = whaleResult.whaleActivity;
      token.signal = whaleResult.signal;
      token.signalStrength = whaleResult.signalStrength;
      token.buyVolume5m = whaleResult.buyVolume;
      token.sellVolume5m = whaleResult.sellVolume;

      if (pair.liquidity?.usd != null) {
        dataStore.setPrevLiquidity(pair.pairAddress, pair.liquidity.usd);
      }
      if (pair.volume?.m5 != null) {
        dataStore.setPrevVolume5m(pair.pairAddress, pair.volume.m5);
      }

      for (const alert of whaleResult.alerts) {
        newAlerts.push(alert);
        dataStore.addAlert(alert);
      }

      if (whaleResult.signal === "buy" || whaleResult.signal === "sell") {
        dataStore.updateSignal({
          pairAddress: token.pairAddress,
          tokenName: token.name,
          tokenSymbol: token.symbol,
          chain: token.chain,
          signal: whaleResult.signal,
          strength: whaleResult.signalStrength ?? 0,
          reasons: whaleResult.signalReasons,
          priceUsd: token.priceUsd,
          timestamp: new Date().toISOString(),
        });
      } else {
        dataStore.removeSignal(token.pairAddress);
      }

      tokens.push(token);
    }

    dataStore.updateTokens(tokens);

    const telegramConfig = dataStore.getTelegramConfig();
    if (telegramConfig.alertsEnabled && newAlerts.length > 0) {
      for (const alert of newAlerts.slice(0, 5)) {
        if (alert.amountUsd >= telegramConfig.minAlertAmount) {
          await sendTelegramAlert(alert).catch((err) =>
            logger.warn({ err }, "Failed to send Telegram alert")
          );
        }
      }
    }

    logger.info(
      { tokenCount: tokens.length, alertCount: newAlerts.length },
      "Refresh complete"
    );
  } catch (err) {
    logger.error({ err }, "Error refreshing token data");
  }
}

export function startPolling(intervalMs = 10000): void {
  logger.info({ intervalMs }, "Starting Dexscreener polling");
  refreshTokenData();
  setInterval(refreshTokenData, intervalMs);
}
