import cron from "node-cron";
import { autoAlert } from "./server/useCase/autoAlert";
import { autoStaticOrder } from "./server/useCase/autoStaticOrder";
import { autoAdjustmentOrder } from "./server/useCase/autoAdjustmentOrder";

cron.schedule("*/30 * * * *", autoAlert);
cron.schedule("*/5 * * * *", autoStaticOrder);
cron.schedule("*/5 * * * *", autoAdjustmentOrder);
