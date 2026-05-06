import { StatsHeader } from "@/components/StatsHeader";
import { TokenTable } from "@/components/TokenTable";
import { WhaleAlerts } from "@/components/WhaleAlerts";
import { ActiveSignals } from "@/components/ActiveSignals";
import { TelegramConfigPanel } from "@/components/TelegramConfigPanel";
import { SmartMoneyFlow } from "@/components/SmartMoneyFlow";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Activity } from "lucide-react";

export default function Dashboard() {
  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col">
      {/* Header */}
      <header className="app-header px-4 md:px-6 py-3 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="relative p-2 rounded-lg" style={{ background: "color-mix(in srgb, var(--neon-green) 10%, transparent)", border: "1px solid color-mix(in srgb, var(--neon-green) 20%, transparent)" }}>
            <Activity className="h-5 w-5 neon-green" />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full" style={{ background: "var(--neon-green)", boxShadow: "0 0 6px var(--neon-green)" }} />
          </div>
          <div>
            <h1 className="font-bold text-base tracking-tight font-mono neon-green">WHALE_ALERT_TERM</h1>
            <p className="text-[9px] text-muted-foreground font-mono uppercase tracking-widest">v2.0.0 // LIVE</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <TelegramConfigPanel />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-3 md:p-5 flex flex-col gap-4 overflow-hidden">
        {/* Stats Row */}
        <StatsHeader />

        {/* Smart Money Flow */}
        <SmartMoneyFlow />

        {/* Main Grid */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-4 gap-4 min-h-0">
          {/* Token Table — takes 3 cols */}
          <div className="lg:col-span-3 min-h-0 flex flex-col" style={{ height: "clamp(400px, 50vh, 600px)" }}>
            <TokenTable />
          </div>

          {/* Right sidebar — signals + alerts */}
          <div className="lg:col-span-1 flex flex-col gap-4 min-h-0">
            <div className="flex-1 min-h-0" style={{ height: "clamp(280px, 24vh, 340px)" }}>
              <ActiveSignals />
            </div>
            <div className="flex-1 min-h-0" style={{ height: "clamp(280px, 24vh, 340px)" }}>
              <WhaleAlerts />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
