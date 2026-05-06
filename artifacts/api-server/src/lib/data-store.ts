import { logger } from "./logger";

export interface TrackedToken {
  pairAddress: string;
  name: string;
  symbol: string;
  chain: string;
  priceUsd: number | null;
  priceChange24h: number | null;
  volumeUsd24h: number | null;
  volumeUsd5m: number | null;
  liquidityUsd: number | null;
  marketCap: number | null;
  buyVolume5m: number | null;
  sellVolume5m: number | null;
  volumeSpike: boolean;
  liquidityChange: number | null;
  whaleActivity: "none" | "whale_buy" | "whale_sell" | "both";
  signal: "none" | "buy" | "sell" | "neutral";
  signalStrength: number | null;
  isMeme: boolean;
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
  private prevLiquidity: Map<string, number> = new Map();
  private prevVolume5m: Map<string, number> = new Map();
  private lastRefreshed: string = new Date().toISOString();

  updateTokens(newTokens: TrackedToken[]): void {
    for (const token of newTokens) {
      this.tokens.set(token.pairAddress, token);
    }
    this.lastRefreshed = new Date().toISOString();
    logger.info({ count: newTokens.length }, "Tokens updated");
  }

  getTokens(filters?: {
    chain?: string;
    minLiquidity?: number;
    memeOnly?: boolean;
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
    return result.sort((a, b) => (b.volumeUsd24h ?? 0) - (a.volumeUsd24h ?? 0));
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

    return {
      totalTokensTracked: this.tokens.size,
      activeSignals: activeSignals.length,
      buySignals: activeSignals.filter((s) => s.signal === "buy").length,
      sellSignals: activeSignals.filter((s) => s.signal === "sell").length,
      whaleAlertsLast1h: recentAlerts.length,
      whaleBuysLast1h: recentAlerts.filter((a) => a.type === "whale_buy").length,
      whaleSellsLast1h: recentAlerts.filter((a) => a.type === "whale_sell").length,
      totalVolumeTracked: Array.from(this.tokens.values()).reduce(
        (sum, t) => sum + (t.volumeUsd24h ?? 0),
        0
      ),
      lastRefreshed: this.lastRefreshed,
    };
  }
}

export const dataStore = new DataStore();
