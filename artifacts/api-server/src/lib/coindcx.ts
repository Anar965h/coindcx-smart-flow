import { logger } from "./logger";

export interface CoinDCXTicker {
  symbol: string;
  market: string;
  lastPriceInr: number;
  change24h: number;
  high24h: number;
  low24h: number;
  volume24h: number;
  bid: number;
  ask: number;
}

export interface FlowComparisonItem {
  symbol: string;
  name: string;
  coinDcxFlowPct: number;
  globalFlowPct: number | null;
  coinDcxChange24h: number;
  coinDcxVolume24h: number;
  coinDcxLastPrice: number;
  globalLiquidityUsd: number | null;
  globalVolumeUsd24h: number | null;
  globalPriceChange24h: number | null;
  signal: "strong_buy" | "buy" | "neutral" | "sell" | "strong_sell";
  listedOnCoinDCX: boolean;
}

interface RawTicker {
  market: string;
  change_24_hour: string | number;
  high: string | number;
  low: string | number;
  volume: string | number;
  last_price: string | number;
  bid: string | number;
  ask: string | number;
  timestamp: number;
}

const COINDCX_BASE = "https://api.coindcx.com";

// Suffixes to strip from market names to get base symbol
const QUOTE_SUFFIXES = ["USDT", "INR", "BTC", "ETH", "BNB"] as const;

function extractSymbol(market: string): string {
  for (const suffix of QUOTE_SUFFIXES) {
    if (market.toUpperCase().endsWith(suffix)) {
      return market.slice(0, -suffix.length).toUpperCase();
    }
  }
  return market.toUpperCase();
}

function isQuoteINR(market: string): boolean {
  return market.toUpperCase().endsWith("INR");
}

function toNumber(v: string | number | undefined): number {
  if (v === undefined || v === null) return 0;
  const n = typeof v === "number" ? v : parseFloat(String(v));
  return isNaN(n) ? 0 : n;
}

// Module-level cache so route handlers can read without re-fetching
let _cachedTickers: CoinDCXTicker[] = [];
let _lastFetch = 0;

async function fetchWithTimeout(url: string, ms = 10000): Promise<Response> {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { Accept: "application/json" },
    });
    clearTimeout(id);
    return res;
  } catch (err) {
    clearTimeout(id);
    throw err;
  }
}

export async function fetchCoinDCXTickers(): Promise<CoinDCXTicker[]> {
  try {
    const res = await fetchWithTimeout(`${COINDCX_BASE}/exchange/ticker`);
    if (!res.ok) {
      logger.warn({ status: res.status }, "CoinDCX ticker fetch failed");
      return _cachedTickers;
    }

    const raw = (await res.json()) as RawTicker[];
    if (!Array.isArray(raw)) return _cachedTickers;

    // Keep only INR pairs with real volume to avoid noise
    const tickers: CoinDCXTicker[] = raw
      .filter((r) => isQuoteINR(r.market) && toNumber(r.volume) > 0)
      .map((r) => ({
        symbol: extractSymbol(r.market),
        market: r.market,
        lastPriceInr: toNumber(r.last_price),
        change24h: toNumber(r.change_24_hour),
        high24h: toNumber(r.high),
        low24h: toNumber(r.low),
        volume24h: toNumber(r.volume),
        bid: toNumber(r.bid),
        ask: toNumber(r.ask),
      }))
      // Filter out stale/zero-price entries
      .filter((t) => t.lastPriceInr > 0);

    _cachedTickers = tickers;
    _lastFetch = Date.now();

    logger.info({ count: tickers.length }, "CoinDCX tickers updated");
    return tickers;
  } catch (err) {
    logger.warn({ err }, "Failed to fetch CoinDCX tickers");
    return _cachedTickers;
  }
}

export function getCachedTickers(): CoinDCXTicker[] {
  return _cachedTickers;
}

export function getListedSymbols(): Set<string> {
  return new Set(_cachedTickers.map((t) => t.symbol.toUpperCase()));
}

export function getLastFetchMs(): number {
  return _lastFetch;
}

/**
 * Estimate CoinDCX flow percentage for a coin.
 * Uses price change + volume momentum heuristic.
 * Positive = inflow, negative = outflow.
 */
export function estimateCoinDCXFlow(ticker: CoinDCXTicker): number {
  // Primary: 24h price change drives flow direction
  // Amplified slightly when price moved >5% (indicates momentum)
  const changeFactor = ticker.change24h;
  const momentum = Math.abs(changeFactor) > 5 ? 1.2 : 1.0;
  return parseFloat((changeFactor * momentum).toFixed(2));
}

/**
 * Estimate global (Dexscreener) flow percentage for a token.
 * Uses liquidity change + price momentum.
 */
export function estimateGlobalFlow(
  liquidityChange1h: number | null,
  priceChange24h: number | null,
  volumeSpike: boolean
): number | null {
  if (liquidityChange1h == null && priceChange24h == null) return null;
  const liqFactor = (liquidityChange1h ?? 0) * 0.6;
  const priceFactor = (priceChange24h ?? 0) * 0.3;
  const spikeFactor = volumeSpike ? 5 : 0;
  return parseFloat((liqFactor + priceFactor + spikeFactor).toFixed(2));
}

/**
 * Derive a 5-level signal from CoinDCX + global flows.
 */
export function deriveSignal(
  coinDcxFlow: number,
  globalFlow: number | null
): "strong_buy" | "buy" | "neutral" | "sell" | "strong_sell" {
  const combined =
    globalFlow != null
      ? coinDcxFlow * 0.5 + globalFlow * 0.5
      : coinDcxFlow;

  if (combined >= 15) return "strong_buy";
  if (combined >= 5) return "buy";
  if (combined <= -15) return "strong_sell";
  if (combined <= -5) return "sell";
  return "neutral";
}

export function startCoinDCXPolling(intervalMs = 30_000): void {
  logger.info({ intervalMs }, "Starting CoinDCX polling");
  fetchCoinDCXTickers();
  setInterval(fetchCoinDCXTickers, intervalMs);
}
