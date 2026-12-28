"use server";

import type { z } from "zod";
import * as data from "@/server/data/settings";
import { runSaveAction } from "@/server/runSaveAction";
import { savePriceAlertSchema } from "@/server/schema/priceAlertSchema";

export const savePriceAlert = async (
  input: z.input<typeof savePriceAlertSchema>
) => runSaveAction(savePriceAlertSchema, input, data.savePriceAlert);
