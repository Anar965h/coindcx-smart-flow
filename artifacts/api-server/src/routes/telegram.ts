import { Router, type IRouter } from "express";
import { dataStore } from "../lib/data-store";
import { sendTestMessage } from "../lib/telegram";
import {
  GetTelegramConfigResponse,
  UpdateTelegramConfigBody,
  UpdateTelegramConfigResponse,
  TestTelegramAlertResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/telegram/config", async (_req, res): Promise<void> => {
  const config = dataStore.getTelegramConfig();
  res.json(
    GetTelegramConfigResponse.parse({
      configured: !!(config.botToken && config.chatId),
      chatId: config.chatId,
      alertsEnabled: config.alertsEnabled,
      minAlertAmount: config.minAlertAmount,
    })
  );
});

router.post("/telegram/config", async (req, res): Promise<void> => {
  const parsed = UpdateTelegramConfigBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { botToken, chatId, alertsEnabled, minAlertAmount } = parsed.data;

  const updated = dataStore.updateTelegramConfig({
    ...(botToken !== undefined ? { botToken } : {}),
    ...(chatId !== undefined ? { chatId } : {}),
    ...(alertsEnabled !== undefined ? { alertsEnabled } : {}),
    ...(minAlertAmount !== undefined ? { minAlertAmount } : {}),
  });

  res.json(
    UpdateTelegramConfigResponse.parse({
      configured: !!(updated.botToken && updated.chatId),
      chatId: updated.chatId,
      alertsEnabled: updated.alertsEnabled,
      minAlertAmount: updated.minAlertAmount,
    })
  );
});

router.post("/telegram/test", async (req, res): Promise<void> => {
  const config = dataStore.getTelegramConfig();

  if (!config.botToken || !config.chatId) {
    res.json(
      TestTelegramAlertResponse.parse({
        success: false,
        message: "Telegram is not configured. Please set bot token and chat ID first.",
      })
    );
    return;
  }

  try {
    await sendTestMessage(config.botToken, config.chatId);
    res.json(
      TestTelegramAlertResponse.parse({
        success: true,
        message: "Test alert sent successfully to Telegram!",
      })
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    res.json(
      TestTelegramAlertResponse.parse({
        success: false,
        message: `Failed to send test alert: ${message}`,
      })
    );
  }
});

export default router;
