import { z } from "zod";
import { CANDLE_INTERVALS } from "../../feature/automaticTrading/constants";

export const saveCryptocurrencyCandleOrderSchema = z.object({
  symbol: z.string().min(1).max(20),
  candleInterval: z.enum(CANDLE_INTERVALS),
  budget: z.number().int().positive().max(100_000_000),
  isEnabled: z.union([z.literal(0), z.literal(1)]),
});

export const candlePricesSchema = saveCryptocurrencyCandleOrderSchema.pick({
  symbol: true,
  candleInterval: true,
});
