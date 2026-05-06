# Crypto Whale Alert Dashboard

A real-time crypto intelligence terminal that tracks meme coins and altcoins, detects whale buys/sells, and generates BUY/SELL signals using the Dexscreener API.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — API server (port 8080, proxied at `/api`)
- `pnpm --filter @workspace/whale-dashboard run dev` — React frontend (port 5000, served at `/`)
- `pnpm --filter @workspace/api-spec run codegen` — regenerate hooks + Zod schemas from OpenAPI spec
- `pnpm run typecheck` — full typecheck across all packages

Required env vars (optional for Telegram):
- `TELEGRAM_BOT_TOKEN` — Telegram bot token (from @BotFather)
- `TELEGRAM_CHAT_ID` — Telegram chat ID to send alerts to

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 + Dexscreener public API (no key needed)
- Frontend: React + Vite, TanStack Query, shadcn/ui, Tailwind CSS
- Validation: Zod (`zod/v4`)
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle for backend)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI source of truth
- `lib/api-client-react/src/generated/api.ts` — generated React Query hooks
- `lib/api-zod/src/generated/api.ts` — generated Zod schemas (server uses these)
- `artifacts/api-server/src/lib/dexscreener.ts` — Dexscreener polling (10s interval)
- `artifacts/api-server/src/lib/whale-detector.ts` — whale activity + signal logic
- `artifacts/api-server/src/lib/data-store.ts` — in-memory data store
- `artifacts/api-server/src/lib/telegram.ts` — Telegram alert sending
- `artifacts/whale-dashboard/src/components/` — TokenTable, WhaleAlerts, ActiveSignals, StatsHeader, TelegramConfigPanel

## Architecture decisions

- **No database**: All token/alert data lives in-memory (DataStore class). The dashboard is real-time intelligence, not historical storage. Data resets on server restart.
- **Dexscreener public API**: Uses `/token-boosts/top/v1` + `/latest/dex/search` endpoints — no API key required.
- **Whale detection via txns ratio**: Dexscreener provides buy/sell tx counts per 5m window; we estimate buy/sell volume from the ratio × total volume to detect whale thresholds ($100k+).
- **Signal generation**: BUY = whale buy + stable liquidity + volume increasing; SELL = whale sell OR liquidity removed OR rapid price drop.
- **Telegram config in-memory**: Bot token and chat ID are stored at runtime (seeded from env vars). Configurable via the UI without restart.

## Product

- Live table of 60+ tracked Solana meme/altcoins with price, volume, liquidity, whale activity badges, and BUY/SELL signals
- Whale alert feed showing real-time whale buys/sells, volume spikes, liquidity events
- Active signals panel with signal strength and reasoning
- Dashboard stats header (total tracked, volume, signal counts, whale alerts in last 1h)
- Filters: chain selector, meme-only toggle, min liquidity input, search
- Telegram integration panel (configure bot token + chat ID, test button, enable/disable)
- Refreshes every 10 seconds

## Gotchas

- After changing the OpenAPI spec, always run codegen: `pnpm --filter @workspace/api-spec run codegen`
- The codegen script patches `lib/api-zod/src/index.ts` after orval runs to remove duplicate exports
- Dexscreener search uses `/latest/dex/search` (not `/dex/search` — that 404s)
- Whale thresholds: $100k buy/sell volume detected in the 5-minute window
- Frontend port is 5000 (changed from scaffold default 26103 which isn't in supported ports list)

## Pointers

- See the `pnpm-workspace` skill for workspace structure and OpenAPI codegen details
- Dexscreener API docs: https://docs.dexscreener.com/api/reference
