import { Router, type IRouter } from "express";
import { dataStore } from "../lib/data-store";
import { GetAlertsQueryParams, GetAlertsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/alerts", async (req, res): Promise<void> => {
  const parsed = GetAlertsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const limit = parsed.data.limit ?? 50;
  const alerts = dataStore.getAlerts(limit);
  res.json(GetAlertsResponse.parse(alerts));
});

export default router;
