import { Router, type IRouter } from "express";
import healthRouter from "./health";
import tokensRouter from "./tokens";
import alertsRouter from "./alerts";
import signalsRouter from "./signals";
import statsRouter from "./stats";
import telegramRouter from "./telegram";
import smartMoneyRouter from "./smart-money";
import coinDCXRouter from "./coindcx";

const router: IRouter = Router();

router.use(healthRouter);
router.use(tokensRouter);
router.use(alertsRouter);
router.use(signalsRouter);
router.use(statsRouter);
router.use(telegramRouter);
router.use(smartMoneyRouter);
router.use(coinDCXRouter);

export default router;
