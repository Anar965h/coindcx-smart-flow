# Crypto Whale Alert Dashboard

A real-time crypto intelligence terminal tracking meme coins and altcoins via Dexscreener, detecting whale activity ($100K threshold), generating BUY/SELL signals, with a premium glassmorphism UI and 3 themes.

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
- Frontend: React + Vite, TanStack Query, shadcn/ui, Tailwind CSS v4
- Validation: Zod (`zod/v4`)
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle for backend)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI source of truth
- `lib/api-client-react/src/generated/api.ts` — generated React Query hooks
- `lib/api-zod/src/generated/api.ts` — generated Zod schemas (server uses these)
- `artifacts/api-server/src/lib/dexscreener.ts` — Dexscreener polling (10s, multi-chain)
- `artifacts/api-server/src/lib/whale-detector.ts` — whale activity + signal logic
- `artifacts/api-server/src/lib/data-store.ts` — in-memory data store w/ liquidity history
- `artifacts/api-server/src/lib/telegram.ts` — Telegram alert sending
- `artifacts/api-server/src/routes/smart-money.ts` — Smart Money Flow endpoint
- `artifacts/whale-dashboard/src/components/` — all UI components
- `artifacts/whale-dashboard/src/lib/theme.tsx` — theme context (dark/light/cyberpunk)
- `artifacts/whale-dashboard/src/index.css` — CSS variables for all 3 themes + glassmorphism

## Architecture decisions

- **No database**: All token/alert data lives in-memory (DataStore class). Resets on restart.
- **Dexscreener public API**: Uses `/token-boosts/top/v1` + `/latest/dex/search` — no key needed.
- **Multi-chain**: Fetches Solana, Ethereum, and Base meme tokens in parallel.
- **Trend scoring**: Each token scored 0-100 based on volume spike, buy ratio, price momentum, volume quality, and liquidity size. Top 20 returned by default.
- **Whale detection via txns ratio**: buy/sell tx counts × total 5m volume → estimates volumes; threshold $100K.
- **Signal generation**: BUY = whale buy + stable liquidity + volume spike; SELL = whale sell OR liquidity removed OR price dropping.
- **Liquidity history**: DataStore keeps 1h of 10-second snapshots per token for `liquidityChange1h` calculation.
- **Smart Money Flow**: Computed from live token data — top 3 liquidity gainers/losers by `liquidityChange5m`.
- **Theme system**: dark/light/cyberpunk stored in localStorage, applied via `data-theme` attribute + CSS class.
- **Telegram config in-memory**: Seeded from env vars, configurable via UI without restart.

## Product

- 6-stat header: tracked tokens, 24h volume, buy/sell signals, whale alerts, total liquidity
- Smart Money Flow section: top 3 rapid liquidity gainers + losers with trend score bars
- Top 20 live market table sorted by trend score with: price, 5m%, 24h%, vol5m, liquidity+change, whale badge, signal badge
- Whale alert feed (real-time: whale buy/sell, volume spike, liquidity added/removed)
- Active signals panel with strength bars and reasoning
- 3-theme toggle in navbar: Dark / Light / Cyberpunk (saved to localStorage)
- Telegram integration panel (configure bot, test, enable/disable)
- All panels refresh every 10 seconds

## Gotchas

- After changing OpenAPI spec, always run codegen: `pnpm --filter @workspace/api-spec run codegen`
- Codegen script patches `lib/api-zod/src/index.ts` to remove duplicate exports
- Dexscreener search: use `/latest/dex/search` (NOT `/dex/search` — 404s)
- Frontend port is 5000; API on 8080 (both proxied through shared reverse proxy at port 80)
- Theme CSS uses `color-mix(in srgb, ...)` — requires modern browser; variables defined per theme class

## Pointers

- See the `pnpm-workspace` skill for workspace structure and OpenAPI codegen details
- Dexscreener API docs: https://docs.dexscreener.com/api/reference
