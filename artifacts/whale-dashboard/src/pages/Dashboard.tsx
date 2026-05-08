import { StatsHeader } from "@/components/StatsHeader";
import { TokenTable } from "@/components/TokenTable";
import { WhaleAlerts } from "@/components/WhaleAlerts";
import { ActiveSignals } from "@/components/ActiveSignals";
import { TelegramConfigPanel } from "@/components/TelegramConfigPanel";
import { SmartMoneyFlow } from "@/components/SmartMoneyFlow";
import { RapidMovers } from "@/components/RapidMovers";
import { CoinDCXPanel } from "@/components/CoinDCXPanel";
import { FlowComparison } from "@/components/FlowComparison";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Activity, IndianRupee } from "lucide-react";

export default function Dashboard() {
  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col">
      {/* ── Header ── */}
      <header className="app-header px-4 md:px-6 py-3 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div
            className="relative p-2 rounded-lg"
            style={{
              background: "color-mix(in srgb, var(--neon-blue) 10%, transparent)",
              border: "1px solid color-mix(in srgb, var(--neon-blue) 22%, transparent)",
            }}
          >
            <IndianRupee className="h-5 w-5" style={{ color: "var(--neon-blue)" }} />
            <span
              className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full animate-pulse"
              style={{
                background: "var(--neon-green)",
                boxShadow: "0 0 6px var(--neon-green)",
              }}
            />
          </div>
          <div>
            <h1 className="font-bold text-base tracking-tight font-mono" style={{ color: "var(--neon-blue)" }}>
              COINDCX_TERMINAL
            </h1>
            <p className="text-[9px] text-muted-foreground font-mono uppercase tracking-widest">
              Smart Money Flow // LIVE
            </p>
          </div>

          {/* Source pills */}
          <div className="hidden md:flex items-center gap-1.5 ml-2">
            <span
              className="text-[8px] font-mono font-bold px-2 py-0.5 rounded-full"
              style={{
                background: "color-mix(in srgb, var(--neon-blue) 12%, transparent)",
                border: "1px solid color-mix(in srgb, var(--neon-blue) 25%, transparent)",
                color: "var(--neon-blue)",
              }}
            >
              CoinDCX
            </span>
            <span
              className="text-[8px] font-mono font-bold px-2 py-0.5 rounded-full"
              style={{
                background: "color-mix(in srgb, var(--neon-purple) 12%, transparent)",
                border: "1px solid color-mix(in srgb, var(--neon-purple) 25%, transparent)",
                color: "var(--neon-purple)",
              }}
            >
              Dexscreener
            </span>
            <Activity className="h-3 w-3 text-muted-foreground animate-pulse" />
          </div>
        </div>

        <div className="flex items-center gap-2 md:gap-3">
          <ThemeToggle />
          <TelegramConfigPanel />
        </div>
      </header>

      {/* ── Main Content ── */}
      <main className="flex-1 p-3 md:p-5 flex flex-col gap-4">
        {/* 1 — Stats Row */}
        <StatsHeader />

        {/* 2 — CoinDCX Top Gainers / Losers */}
        <CoinDCXPanel />

        {/* 3 — CoinDCX vs Global Smart Flow comparison */}
        <FlowComparison />

        {/* 4 — Dex Smart Money Flow (liquidity-based) */}
        <SmartMoneyFlow />

        {/* 5 — Rapid Gainers & Losers (Dex 5m) */}
        <RapidMovers />

        {/* 6 — Market Table + Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          {/* Token Table (3/4 width) */}
          <div className="lg:col-span-3">
            <div className="h-[540px] md:h-[600px]">
              <TokenTable />
            </div>
          </div>

          {/* Right sidebar: signals + whale feed */}
          <div className="lg:col-span-1 flex flex-col gap-4">
            <div className="h-[260px] md:h-[290px]">
              <ActiveSignals />
            </div>
            <div className="h-[260px] md:h-[290px]">
              <WhaleAlerts />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
