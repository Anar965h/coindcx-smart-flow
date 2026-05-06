import { logger } from "./logger";

export interface TrackedToken {
  pairAddress: string;
  name: string;
  symbol: string;
  chain: string;
  priceUsd: number | null;
  priceChange5m: number | null;
  priceChange1h: number | null;
  priceChange24h: number | null;
  volumeUsd5m: number | null;
  volumeUsd1h: number | null;
  volumeUsd6h: number | null;
  volumeUsd24h: number | null;
  liquidityUsd: number | null;
  liquidityChange5m: number | null;
  liquidityChange1h: number | null;
  marketCap: number | null;
  buyVolume5m: number | null;
  sellVolume5m: number | null;
  buys5m: number | null;
  sells5m: number | null;
  buys1h: number | null;
  sells1h: number | null;
  volumeSpike: boolean;
  trendScore: number | null;
  whaleActivity: "none" | "whale_buy" | "whale_sell" | "both";
  signal: "none" | "buy" | "sell" | "neutral";
  signalStrength: number | null;
  isMeme: boolean;
  isActive: boolean;
  lastUpdated: string;
}

export interface WhaleAlert {
  id: string;
  pairAddress: string;
  tokenName: string;
  tokenSymbol: string;
  chain: string;
  type: "whale_buy" | "whale_sell" | "volume_spike" | "liquidity_added" | "liquidity_removed";
  amountUsd: number;
  priceUsd: number;
  timestamp: string;
  description: string;
}

export interface TradeSignal {
  pairAddress: string;
  tokenName: string;
  tokenSymbol: string;
  chain: string;
  signal: "buy" | "sell";
  strength: number;
  reasons: string[];
  priceUsd: number | null;
  timestamp: string;
}

export interface TelegramConfig {
  botToken: string | null;
  chatId: string | null;
  alertsEnabled: boolean;
  minAlertAmount: number;
}

// Historical snapshot for multi-timeframe tracking
interface LiquiditySnapshot {
  liquidityUsd: number;
  volumeUsd: number;
  timestamp: number;
}

class DataStore {
  private tokens: Map<string, TrackedToken> = new Map();
  private alerts: WhaleAlert[] = [];
  private signals: Map<string, TradeSignal> = new Map();
  private telegramConfig: TelegramConfig = {
    botToken: process.env.TELEGRAM_BOT_TOKEN || null,
    chatId: process.env.TELEGRAM_CHAT_ID || null,
    alertsEnabled: !!(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID),
    minAlertAmount: 100000,
  };

  // Multi-timeframe historical data: pairAddress -> array of snapshots (last 60 mins)
  private liquidityHistory: Map<string, LiquiditySnapshot[]> = new Map();
  private prevLiquidity: Map<string, number> = new Map();
  private prevVolume5m: Map<string, number> = new Map();
  private lastRefreshed: string = new Date().toISOString();

  updateTokens(newTokens: TrackedToken[]): void {
    // Record snapshots for historical tracking
    const now = Date.now();
    for (const token of newTokens) {
      if (token.liquidityUsd != null) {
        const history = this.liquidityHistory.get(token.pairAddress) ?? [];
        history.push({
          liquidityUsd: token.liquidityUsd,
          volumeUsd: token.volumeUsd5m ?? 0,
          timestamp: now,
        });
        // Keep 1h of snapshots (max ~360 at 10s intervals)
        const cutoff = now - 70 * 60 * 1000;
        const pruned = history.filter((h) => h.timestamp > cutoff);
        this.liquidityHistory.set(token.pairAddress, pruned);
      }
      this.tokens.set(token.pairAddress, token);
    }
    this.lastRefreshed = new Date().toISOString();
    logger.info({ count: newTokens.length }, "Tokens updated");
  }

  getTokens(filters?: {
    chain?: string;
    minLiquidity?: number;
    memeOnly?: boolean;
    limit?: number;
  }): TrackedToken[] {
    let result = Array.from(this.tokens.values());
    if (filters?.chain) {
      result = result.filter((t) => t.chain.toLowerCase() === filters.chain!.toLowerCase());
    }
    if (filters?.minLiquidity != null) {
      result = result.filter((t) => (t.liquidityUsd ?? 0) >= filters.minLiquidity!);
    }
    if (filters?.memeOnly) {
      result = result.filter((t) => t.isMeme);
    }
    // Sort by trend score then volume
    result = result
      .filter((t) => t.isActive)
      .sort((a, b) => (b.trendScore ?? 0) - (a.trendScore ?? 0));
    const limit = filters?.limit ?? 20;
    return result.slice(0, limit);
  }

  addAlert(alert: WhaleAlert): void {
    this.alerts.unshift(alert);
    if (this.alerts.length > 500) {
      this.alerts = this.alerts.slice(0, 500);
    }
  }

  getAlerts(limit = 50): WhaleAlert[] {
    return this.alerts.slice(0, limit);
  }

  updateSignal(signal: TradeSignal): void {
    this.signals.set(signal.pairAddress, signal);
  }

  removeSignal(pairAddress: string): void {
    this.signals.delete(pairAddress);
  }

  getSignals(): TradeSignal[] {
    return Array.from(this.signals.values()).sort((a, b) => b.strength - a.strength);
  }

  getSmartMoneyFlow(): {
    rapidGainers: TrackedToken[];
    rapidLosers: TrackedToken[];
    totalLiquidityAdded: number;
    totalLiquidityRemoved: number;
    totalWhaleBuys: number;
    totalWhaleSells: number;
    topInflowToken: TrackedToken | null;
    topOutflowToken: TrackedToken | null;
  } {
    const all = Array.from(this.tokens.values()).filter((t) => t.isActive);

    // Gainers = positive 5m liquidity change with volume
    const gainers = all
      .filter((t) => (t.liquidityChange5m ?? 0) > 0 && (t.liquidityUsd ?? 0) > 1000)
      .sort((a, b) => (b.liquidityChange5m ?? 0) - (a.liquidityChange5m ?? 0))
      .slice(0, 3);

    const losers = all
      .filter((t) => (t.liquidityChange5m ?? 0) < 0)
      .sort((a, b) => (a.liquidityChange5m ?? 0) - (b.liquidityChange5m ?? 0))
      .slice(0, 3);

    const totalLiquidityAdded = gainers.reduce((s, t) => {
      const liq = t.liquidityUsd ?? 0;
      const pct = (t.liquidityChange5m ?? 0) / 100;
      return s + liq * pct;
    }, 0);

    const totalLiquidityRemoved = Math.abs(
      losers.reduce((s, t) => {
        const liq = t.liquidityUsd ?? 0;
        const pct = (t.liquidityChange5m ?? 0) / 100;
        return s + liq * pct;
      }, 0)
    );

    const whaleTokens = all.filter(
      (t) => t.whaleActivity === "whale_buy" || t.whaleActivity === "both"
    );
    const whaleSellTokens = all.filter(
      (t) => t.whaleActivity === "whale_sell" || t.whaleActivity === "both"
    );

    const totalWhaleBuys = whaleTokens.reduce((s, t) => s + (t.buyVolume5m ?? 0), 0);
    const totalWhaleSells = whaleSellTokens.reduce((s, t) => s + (t.sellVolume5m ?? 0), 0);

    return {
      rapidGainers: gainers,
      rapidLosers: losers,
      totalLiquidityAdded,
      totalLiquidityRemoved,
      totalWhaleBuys,
      totalWhaleSells,
      topInflowToken: gainers[0] ?? null,
      topOutflowToken: losers[0] ?? null,
    };
  }

  getLiquidityHistory(pairAddress: string): LiquiditySnapshot[] {
    return this.liquidityHistory.get(pairAddress) ?? [];
  }

  getPrevLiquidity(pairAddress: string): number | undefined {
    return this.prevLiquidity.get(pairAddress);
  }

  setPrevLiquidity(pairAddress: string, value: number): void {
    this.prevLiquidity.set(pairAddress, value);
  }

  getPrevVolume5m(pairAddress: string): number | undefined {
    return this.prevVolume5m.get(pairAddress);
  }

  setPrevVolume5m(pairAddress: string, value: number): void {
    this.prevVolume5m.set(pairAddress, value);
  }

  getTelegramConfig(): TelegramConfig {
    return { ...this.telegramConfig };
  }

  updateTelegramConfig(config: Partial<TelegramConfig>): TelegramConfig {
    this.telegramConfig = { ...this.telegramConfig, ...config };
    return { ...this.telegramConfig };
  }

  getStats() {
    const now = Date.now();
    const oneHourAgo = now - 60 * 60 * 1000;
    const recentAlerts = this.alerts.filter(
      (a) => new Date(a.timestamp).getTime() > oneHourAgo
    );
    const activeSignals = Array.from(this.signals.values());
    const allTokens = Array.from(this.tokens.values());

    return {
      totalTokensTracked: allTokens.filter((t) => t.isActive).length,
      activeSignals: activeSignals.length,
      buySignals: activeSignals.filter((s) => s.signal === "buy").length,
      sellSignals: activeSignals.filter((s) => s.signal === "sell").length,
      whaleAlertsLast1h: recentAlerts.length,
      whaleBuysLast1h: recentAlerts.filter((a) => a.type === "whale_buy").length,
      whaleSellsLast1h: recentAlerts.filter((a) => a.type === "whale_sell").length,
      totalVolumeTracked: allTokens.reduce((s, t) => s + (t.volumeUsd24h ?? 0), 0),
      totalLiquidityTracked: allTokens.reduce((s, t) => s + (t.liquidityUsd ?? 0), 0),
      lastRefreshed: this.lastRefreshed,
    };
  }
}

export const dataStore = new DataStore();
