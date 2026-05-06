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
  "safe", "rocket", "diamond", "hands", "yolo", "goreng", "fun", "wow",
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
      headers: { "Accept": "application/json" },
    });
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
    if (!res.ok) {
      logger.warn({ status: res.status }, "token-boosts endpoint returned non-OK");
      return [];
    }
    const boosts = await res.json() as BoostToken[];
    if (!Array.isArray(boosts)) return [];

    const solanBoosts = boosts
      .filter((b) => b.chainId === "solana" && b.tokenAddress)
      .slice(0, 10);

    const pairs: DexPair[] = [];
    await Promise.allSettled(
      solanBoosts.map(async (b) => {
        try {
          const r = await fetchWithTimeout(
            `${DEXSCREENER_BASE}/latest/dex/tokens/${b.tokenAddress}`
          );
          if (!r.ok) return;
          const data = await r.json() as { pairs?: DexPair[] };
          if (data.pairs) pairs.push(...data.pairs.slice(0, 3));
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

async function fetchSearchPairs(query: string, chainFilter = "solana"): Promise<DexPair[]> {
  try {
    const res = await fetchWithTimeout(
      `${DEXSCREENER_BASE}/latest/dex/search?q=${encodeURIComponent(query)}`
    );
    if (!res.ok) return [];
    const data = await res.json() as { pairs?: DexPair[] };
    if (!data.pairs) return [];
    return data.pairs.filter(
      (p) =>
        p.chainId === chainFilter &&
        (p.liquidity?.usd ?? 0) > 5000 &&
        (p.volume?.h24 ?? 0) > 500
    );
  } catch (err) {
    logger.warn({ err, query }, "Failed to fetch search pairs");
    return [];
  }
}

function pairToToken(pair: DexPair): TrackedToken {
  const vol5m = pair.volume?.m5 ?? 0;
  const prevVol = dataStore.getPrevVolume5m(pair.pairAddress) ?? vol5m;
  const volumeSpike = prevVol > 0 && vol5m > prevVol * 1.5;

  const prevLiqUsd = dataStore.getPrevLiquidity(pair.pairAddress);
  const liquidityUsd = pair.liquidity?.usd ?? null;
  const liquidityChange =
    prevLiqUsd != null && liquidityUsd != null && prevLiqUsd > 0
      ? ((liquidityUsd - prevLiqUsd) / prevLiqUsd) * 100
      : null;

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
    marketCap: pair.marketCap ?? pair.fdv ?? null,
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

const MEME_SEARCH_QUERIES = ["bonk", "wif", "pepe", "meme", "cat", "dog"];

export async function refreshTokenData(): Promise<void> {
  logger.info("Refreshing token data from Dexscreener");

  try {
    const [boostPairs, ...searchResults] = await Promise.all([
      fetchBoostTokenPairs(),
      ...MEME_SEARCH_QUERIES.map((q) => fetchSearchPairs(q, "solana")),
    ]);

    const allPairs = [
      ...boostPairs,
      ...searchResults.flat(),
    ];

    const seen = new Set<string>();
    const uniquePairs = allPairs.filter((p) => {
      if (seen.has(p.pairAddress)) return false;
      seen.add(p.pairAddress);
      return true;
    });

    logger.info({ raw: uniquePairs.length }, "Raw pairs fetched");

    const tokens: TrackedToken[] = [];
    const newAlerts: WhaleAlert[] = [];

    for (const pair of uniquePairs.slice(0, 120)) {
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
