"use server";

import type { z } from "zod";
import * as data from "@/server/data/settings";
import { runSaveAction } from "@/server/runSaveAction";
import { saveCryptocurrencyAdjustmentOrderSchema } from "@/server/schema/cryptocurrencyAdjustmentOrderSchema";
import { saveCryptocurrencyStaticOrderListSchema } from "@/server/schema/cryptocurrencyStaticOrderSchema";

export const saveStaticOrderList = async (
  input: z.input<typeof saveCryptocurrencyStaticOrderListSchema>
) =>
  runSaveAction(
    saveCryptocurrencyStaticOrderListSchema,
    input,
    data.saveStaticOrderList
  );

export const saveAdjustmentOrder = async (
  input: z.input<typeof saveCryptocurrencyAdjustmentOrderSchema>
) =>
  runSaveAction(
    saveCryptocurrencyAdjustmentOrderSchema,
    input,
    data.saveAdjustmentOrder
  );
