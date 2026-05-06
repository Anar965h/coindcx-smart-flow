import { logger } from "./logger";
import { WhaleAlert, dataStore } from "./data-store";

function formatAlertMessage(alert: WhaleAlert): string {
  const emoji = {
    whale_buy: "🐋🟢",
    whale_sell: "🐋🔴",
    volume_spike: "📊⚡",
    liquidity_added: "💧✅",
    liquidity_removed: "💧⚠️",
  }[alert.type] ?? "🔔";

  const typeLabel = {
    whale_buy: "WHALE BUY",
    whale_sell: "WHALE SELL",
    volume_spike: "VOLUME SPIKE",
    liquidity_added: "LIQUIDITY ADDED",
    liquidity_removed: "LIQUIDITY REMOVED",
  }[alert.type] ?? alert.type.toUpperCase();

  const formattedAmount = alert.amountUsd >= 1_000_000
    ? `$${(alert.amountUsd / 1_000_000).toFixed(2)}M`
    : alert.amountUsd >= 1_000
    ? `$${(alert.amountUsd / 1_000).toFixed(1)}K`
    : `$${alert.amountUsd.toFixed(2)}`;

  return [
    `${emoji} *${typeLabel}*`,
    ``,
    `Token: *${alert.tokenSymbol}* (${alert.tokenName})`,
    `Chain: ${alert.chain}`,
    `Amount: ${formattedAmount}`,
    `Price: $${alert.priceUsd.toFixed(8)}`,
    `Time: ${new Date(alert.timestamp).toUTCString()}`,
    ``,
    `[View on Dexscreener](https://dexscreener.com/${alert.chain}/${alert.pairAddress})`,
  ].join("\n");
}

export async function sendTelegramAlert(alert: WhaleAlert): Promise<void> {
  const config = dataStore.getTelegramConfig();

  if (!config.botToken || !config.chatId) {
    logger.debug("Telegram not configured, skipping alert");
    return;
  }

  const message = formatAlertMessage(alert);
  const url = `https://api.telegram.org/bot${config.botToken}/sendMessage`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: config.chatId,
      text: message,
      parse_mode: "Markdown",
      disable_web_page_preview: false,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Telegram API error ${res.status}: ${body}`);
  }

  logger.info({ type: alert.type, token: alert.tokenSymbol }, "Telegram alert sent");
}

export async function sendTestMessage(botToken: string, chatId: string): Promise<void> {
  const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: "🐋 *Whale Alert Dashboard* is now connected!\n\nYou will receive alerts for whale buys/sells above your configured threshold.",
      parse_mode: "Markdown",
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Telegram API error ${res.status}: ${body}`);
  }
}
