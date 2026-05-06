import { Router, type IRouter } from "express";
import { dataStore } from "../lib/data-store";
import { GetSignalsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/signals", async (_req, res): Promise<void> => {
  const signals = dataStore.getSignals();
  res.json(GetSignalsResponse.parse(signals));
});

export default router;
