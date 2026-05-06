import { Router, type IRouter } from "express";
import { dataStore } from "../lib/data-store";
import { GetStatsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/stats", async (_req, res): Promise<void> => {
  const stats = dataStore.getStats();
  res.json(GetStatsResponse.parse(stats));
});

export default router;
