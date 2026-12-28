"use server";

import { z } from "zod";
import {
  TRADING_METHODS,
  type TradingMethod,
} from "@/feature/automaticTrading/constants";
import * as data from "@/server/data/settings";
import { runSaveAction } from "@/server/runSaveAction";
import { saveCryptocurrencyAdjustmentOrderSchema } from "@/server/schema/cryptocurrencyAdjustmentOrderSchema";
import {
  candlePricesSchema,
  saveCryptocurrencyCandleOrderSchema,
} from "@/server/schema/cryptocurrencyCandleOrderSchema";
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

export const saveCandleOrder = async (
  input: z.input<typeof saveCryptocurrencyCandleOrderSchema>
) =>
  runSaveAction(
    saveCryptocurrencyCandleOrderSchema,
    input,
    data.saveCandleOrder
  );

export const clearCandlePosition = async () =>
  runSaveAction(z.undefined(), undefined, data.clearCandlePosition);

export const disableTradingMethod = async (method: TradingMethod) =>
  runSaveAction(z.enum(TRADING_METHODS), method, data.disableTradingMethod);

export const fetchCandlePrices = async (
  input: z.input<typeof candlePricesSchema>
) => {
  const parsed = candlePricesSchema.safeParse(input);
  if (!parsed.success) return null;
  try {
    return await data.getCandlePrices(parsed.data);
  } catch (error) {
    console.error("Candle prices error:", error);
    return null;
  }
};
