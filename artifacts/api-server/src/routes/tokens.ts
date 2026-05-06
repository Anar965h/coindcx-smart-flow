import { Router, type IRouter } from "express";
import { dataStore } from "../lib/data-store";
import { GetTokensQueryParams, GetTokensResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/tokens", async (req, res): Promise<void> => {
  const parsed = GetTokensQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { chain, minLiquidity, memeOnly, limit } = parsed.data;

  const tokens = dataStore.getTokens({
    chain: chain ?? undefined,
    minLiquidity: minLiquidity ?? undefined,
    memeOnly: memeOnly ?? undefined,
    limit: limit ?? 20,
  });

  res.json(GetTokensResponse.parse(tokens));
});

export default router;
