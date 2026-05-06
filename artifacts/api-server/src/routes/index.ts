import { Router, type IRouter } from "express";
import healthRouter from "./health";
import dashboardRouter from "./security/dashboard";
import logsRouter from "./security/logs";
import investigateRouter from "./security/investigate";
import threatsRouter from "./security/threats";
import timelineRouter from "./security/timeline";
import alertsRouter from "./security/alerts";
import chatRouter from "./security/chat";

const router: IRouter = Router();

router.use(healthRouter);
router.use(dashboardRouter);
router.use(logsRouter);
router.use(investigateRouter);
router.use(threatsRouter);
router.use(timelineRouter);
router.use(alertsRouter);
router.use(chatRouter);

export default router;
