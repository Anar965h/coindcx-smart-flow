import { logger } from "./logger";
import { dataStore, TrackedToken, WhaleAlert } from "./data-store";
import { detectWhaleActivity } from "./whale-detector";
import { sendTelegramAlert } from "./telegram";

const DEXSCREENER_BASE = "https://api.dexscreener.com";

const MEME_KEYWORDS = [
  "pepe", "doge", "shib", "floki", "meme", "inu", "moon", "elon", "pump",
  "bonk", "wif", "bome", "myro", "popcat", "cat", "frog", "ape", "chad",
  "wojak", "cope", "snek", "brett", "toshi", "mog", "neiro", "turbo",
  "hamster", "rat", "duck", "goat", "bat", "pnut", "baby", "cum", "gme",
  "safe", "rocket", "diamond", "hands", "yolo",
];

function isMemeToken(name: string, symbol: string): boolean {
  const combined = `${name} ${symbol}`.toLowerCase();
  return MEME_KEYWORDS.some((kw) => combined.includes(kw));
}

async function fetchWithTimeout(url: string, timeoutMs = 8000): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(id);
    return res;
  } catch (err) {
    clearTimeout(id);
    throw err;
  }
}

interface DexPair {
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
  txns?: { m5?: { buys?: number; sells?: number }; h1?: { buys?: number; sells?: number } };
}

async function fetchTrendingPairs(): Promise<DexPair[]> {
  const urls = [
    `${DEXSCREENER_BASE}/token-boosts/top/v1`,
    `${DEXSCREENER_BASE}/token-profiles/latest/v1`,
  ];

  const results: DexPair[] = [];

  for (const url of urls) {
    try {
      const res = await fetchWithTimeout(url);
      if (!res.ok) continue;
      const data = await res.json() as { pairs?: DexPair[]; tokenAddress?: string; chainId?: string }[];
      if (Array.isArray(data)) {
        for (const item of data) {
          if (item.tokenAddress && item.chainId) {
            const pairRes = await fetchWithTimeout(
              `${DEXSCREENER_BASE}/dex/tokens/${item.tokenAddress}`
            );
            if (pairRes.ok) {
              const pairData = await pairRes.json() as { pairs?: DexPair[] };
              if (pairData.pairs) results.push(...pairData.pairs);
            }
          }
        }
      }
    } catch (err) {
      logger.warn({ err, url }, "Failed to fetch from dexscreener url");
    }
  }

  return results;
}

async function fetchSolanaMemePairs(): Promise<DexPair[]> {
  const searchTerms = ["solana", "sol"];
  const results: DexPair[] = [];

  for (const term of searchTerms) {
    try {
      const res = await fetchWithTimeout(
        `${DEXSCREENER_BASE}/dex/search?q=${term}`
      );
      if (!res.ok) continue;
      const data = await res.json() as { pairs?: DexPair[] };
      if (data.pairs) {
        const solanaPairs = data.pairs.filter(
          (p) => p.chainId === "solana" && (p.liquidity?.usd ?? 0) > 10000
        );
        results.push(...solanaPairs);
      }
    } catch (err) {
      logger.warn({ err, term }, "Failed to fetch solana pairs");
    }
  }

  return results;
}

async function fetchTopPairsByChain(chain: string, limit = 50): Promise<DexPair[]> {
  const queries = ["meme", "pepe", "doge", "cat", "bonk", "wif"];
  const results: DexPair[] = [];

  for (const q of queries) {
    try {
      const res = await fetchWithTimeout(
        `${DEXSCREENER_BASE}/dex/search?q=${q}`
      );
      if (!res.ok) continue;
      const data = await res.json() as { pairs?: DexPair[] };
      if (data.pairs) {
        const filtered = data.pairs.filter(
          (p) =>
            p.chainId === chain &&
            (p.liquidity?.usd ?? 0) > 5000 &&
            (p.volume?.h24 ?? 0) > 1000
        );
        results.push(...filtered);
      }
    } catch (err) {
      logger.warn({ err, q }, "Failed to fetch pairs for query");
    }
  }

  const seen = new Set<string>();
  return results
    .filter((p) => {
      if (seen.has(p.pairAddress)) return false;
      seen.add(p.pairAddress);
      return true;
    })
    .slice(0, limit);
}

function pairToToken(pair: DexPair, prevVolume5m?: number): TrackedToken {
  const vol5m = pair.volume?.m5 ?? 0;
  const prevVol = prevVolume5m ?? vol5m;
  const volumeSpike = prevVol > 0 && vol5m > prevVol * 1.5;

  const prevLiqUsd = dataStore.getPrevLiquidity(pair.pairAddress);
  const liquidityUsd = pair.liquidity?.usd ?? null;
  const liquidityChange =
    prevLiqUsd && liquidityUsd ? ((liquidityUsd - prevLiqUsd) / prevLiqUsd) * 100 : null;

  return {
    pairAddress: pair.pairAddress,
    name: pair.baseToken.name,
    symbol: pair.baseToken.symbol,
    chain: pair.chainId,
    priceUsd: pair.priceUsd ? parseFloat(pair.priceUsd) : null,
    priceChange24h: pair.priceChange?.h24 ?? null,
    volumeUsd24h: pair.volume?.h24 ?? null,
    volumeUsd5m: vol5m,
    liquidityUsd,
    marketCap: pair.marketCap ?? null,
    buyVolume5m: null,
    sellVolume5m: null,
    volumeSpike,
    liquidityChange,
    whaleActivity: "none",
    signal: "none",
    signalStrength: null,
    isMeme: isMemeToken(pair.baseToken.name, pair.baseToken.symbol),
    lastUpdated: new Date().toISOString(),
  };
}

export async function refreshTokenData(): Promise<void> {
  logger.info("Refreshing token data from Dexscreener");

  try {
    const [solanaPairs, topPairs] = await Promise.all([
      fetchSolanaMemePairs(),
      fetchTopPairsByChain("solana", 50),
    ]);

    const allPairs = [...solanaPairs, ...topPairs];
    const seen = new Set<string>();
    const uniquePairs = allPairs.filter((p) => {
      if (seen.has(p.pairAddress)) return false;
      seen.add(p.pairAddress);
      return true;
    });

    const tokens: TrackedToken[] = [];
    const newAlerts: WhaleAlert[] = [];

    for (const pair of uniquePairs.slice(0, 100)) {
      const prevVol5m = dataStore.getPrevVolume5m(pair.pairAddress);
      const token = pairToToken(pair, prevVol5m);

      const whaleResult = detectWhaleActivity(token, pair);
      token.whaleActivity = whaleResult.whaleActivity;
      token.signal = whaleResult.signal;
      token.signalStrength = whaleResult.signalStrength;
      token.buyVolume5m = whaleResult.buyVolume;
      token.sellVolume5m = whaleResult.sellVolume;

      if (pair.liquidity?.usd) {
        dataStore.setPrevLiquidity(pair.pairAddress, pair.liquidity.usd);
      }
      if (pair.volume?.m5 != null) {
        dataStore.setPrevVolume5m(pair.pairAddress, pair.volume.m5);
      }

      for (const alert of whaleResult.alerts) {
        newAlerts.push(alert);
        dataStore.addAlert(alert);
      }

      if (whaleResult.signal !== "none" && whaleResult.signal !== "neutral") {
        dataStore.updateSignal({
          pairAddress: token.pairAddress,
          tokenName: token.name,
          tokenSymbol: token.symbol,
          chain: token.chain,
          signal: whaleResult.signal as "buy" | "sell",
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

    logger.info({ tokenCount: tokens.length, alertCount: newAlerts.length }, "Refresh complete");
  } catch (err) {
    logger.error({ err }, "Error refreshing token data");
  }
}

export function startPolling(intervalMs = 10000): void {
  logger.info({ intervalMs }, "Starting Dexscreener polling");
  refreshTokenData();
  setInterval(refreshTokenData, intervalMs);
}
