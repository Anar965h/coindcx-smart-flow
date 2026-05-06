import { StatsHeader } from "@/components/StatsHeader";
import { TokenTable } from "@/components/TokenTable";
import { WhaleAlerts } from "@/components/WhaleAlerts";
import { ActiveSignals } from "@/components/ActiveSignals";
import { TelegramConfigPanel } from "@/components/TelegramConfigPanel";
import { Activity } from "lucide-react";

export default function Dashboard() {
  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col">
      {/* Header */}
      <header className="border-b border-card-border bg-card px-4 md:px-6 py-3 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 p-2 rounded-lg border border-primary/20">
            <Activity className="h-5 w-5 text-primary terminal-glow-green" />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight font-mono">WHALE_ALERT_TERM</h1>
            <p className="text-[10px] text-muted-foreground font-mono uppercase tracking-widest">v1.0.4 // Connection Secure</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <TelegramConfigPanel />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-6 overflow-hidden flex flex-col">
        <StatsHeader />
        
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-4 gap-6 min-h-0">
          <div className="lg:col-span-3 min-h-0 flex flex-col h-[500px] lg:h-auto">
            <TokenTable />
          </div>
          
          <div className="lg:col-span-1 flex flex-col gap-6 min-h-0">
            <div className="flex-1 min-h-0 h-[400px] lg:h-auto">
              <ActiveSignals />
            </div>
            <div className="flex-1 min-h-0 h-[400px] lg:h-auto">
              <WhaleAlerts />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
