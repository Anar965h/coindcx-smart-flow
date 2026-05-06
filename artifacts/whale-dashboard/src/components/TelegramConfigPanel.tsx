import { useState, useEffect } from "react";
import { useGetTelegramConfig, useUpdateTelegramConfig, useTestTelegramAlert, getGetTelegramConfigQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Settings, Send, CheckCircle2, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export function TelegramConfigPanel() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data: config, isLoading } = useGetTelegramConfig({
    query: {
      queryKey: getGetTelegramConfigQueryKey(),
    }
  });

  const updateConfig = useUpdateTelegramConfig();
  const testAlert = useTestTelegramAlert();

  const [botToken, setBotToken] = useState("");
  const [chatId, setChatId] = useState("");
  const [alertsEnabled, setAlertsEnabled] = useState(false);
  const [minAlertAmount, setMinAlertAmount] = useState("10000");

  useEffect(() => {
    if (config) {
      setChatId(config.chatId || "");
      setAlertsEnabled(config.alertsEnabled);
      setMinAlertAmount(config.minAlertAmount.toString());
      // Note: We don't get the botToken back for security reasons, so we leave it empty unless changing
    }
  }, [config]);

  const handleSave = () => {
    updateConfig.mutate({
      data: {
        botToken: botToken ? botToken : undefined,
        chatId: chatId ? chatId : null,
        alertsEnabled,
        minAlertAmount: Number(minAlertAmount),
      }
    }, {
      onSuccess: () => {
        toast({
          title: "Configuration Saved",
          description: "Telegram alert settings have been updated.",
        });
        setBotToken(""); // Clear the input after saving
        queryClient.invalidateQueries({ queryKey: getGetTelegramConfigQueryKey() });
        setOpen(false);
      },
      onError: (error) => {
        toast({
          title: "Error",
          description: "Failed to save configuration.",
          variant: "destructive",
        });
      }
    });
  };

  const handleTest = () => {
    testAlert.mutate(undefined, {
      onSuccess: (result) => {
        if (result.success) {
          toast({
            title: "Test Alert Sent",
            description: result.message,
          });
        } else {
          toast({
            title: "Test Failed",
            description: result.message,
            variant: "destructive",
          });
        }
      },
      onError: () => {
        toast({
          title: "Error",
          description: "Failed to send test alert.",
          variant: "destructive",
        });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="font-mono h-8 border-card-border bg-card hover:bg-white/5">
          <Settings className="mr-2 h-4 w-4" />
          Alert Settings
          {config?.configured && config?.alertsEnabled && (
            <span className="ml-2 w-2 h-2 rounded-full bg-[#00ff88] terminal-glow-green" />
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] bg-card border-card-border">
        <DialogHeader>
          <DialogTitle className="font-mono text-xl flex items-center gap-2">
            <Send className="h-5 w-5 text-cyan-400" />
            Telegram Alerts
          </DialogTitle>
          <DialogDescription className="font-mono text-xs">
            Configure bot to receive real-time whale alerts in Telegram.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="py-6 text-center text-muted-foreground font-mono">Loading config...</div>
        ) : (
          <div className="grid gap-4 py-4">
            {config?.configured && (
              <div className="flex items-center gap-2 p-3 bg-green-500/10 text-green-500 rounded-md border border-green-500/20 font-mono text-sm mb-2">
                <CheckCircle2 className="h-4 w-4" />
                Telegram bot is configured
              </div>
            )}
            
            {!config?.configured && (
              <div className="flex items-start gap-2 p-3 bg-amber-500/10 text-amber-500 rounded-md border border-amber-500/20 font-mono text-xs mb-2">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <p>Create a bot via @BotFather on Telegram, paste the token here, and provide your chat ID.</p>
              </div>
            )}

            <div className="grid gap-2">
              <Label htmlFor="botToken" className="font-mono text-xs">Bot Token {config?.configured && "(leave blank to keep current)"}</Label>
              <Input
                id="botToken"
                type="password"
                value={botToken}
                onChange={(e) => setBotToken(e.target.value)}
                placeholder="1234567890:AAH..."
                className="font-mono bg-background/50 border-card-border"
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="chatId" className="font-mono text-xs">Chat ID</Label>
              <Input
                id="chatId"
                value={chatId}
                onChange={(e) => setChatId(e.target.value)}
                placeholder="-100123456789"
                className="font-mono bg-background/50 border-card-border"
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="minAlertAmount" className="font-mono text-xs">Minimum Alert Value (USD)</Label>
              <Input
                id="minAlertAmount"
                type="number"
                value={minAlertAmount}
                onChange={(e) => setMinAlertAmount(e.target.value)}
                className="font-mono bg-background/50 border-card-border"
              />
            </div>
            
            <div className="flex items-center justify-between p-3 border border-card-border rounded-md bg-background/30 mt-2">
              <div className="space-y-0.5">
                <Label htmlFor="alertsEnabled" className="font-mono text-sm font-bold">Enable Alerts</Label>
                <p className="text-xs text-muted-foreground font-mono">Send messages to Telegram</p>
              </div>
              <Switch
                id="alertsEnabled"
                checked={alertsEnabled}
                onCheckedChange={setAlertsEnabled}
              />
            </div>
          </div>
        )}
        
        <div className="flex justify-between pt-4 border-t border-card-border">
          <Button 
            variant="outline" 
            className="font-mono border-card-border"
            onClick={handleTest}
            disabled={!config?.configured || testAlert.isPending}
          >
            {testAlert.isPending ? "Sending..." : "Test Alert"}
          </Button>
          <Button 
            className="font-mono bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={handleSave}
            disabled={updateConfig.isPending}
          >
            {updateConfig.isPending ? "Saving..." : "Save Config"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
