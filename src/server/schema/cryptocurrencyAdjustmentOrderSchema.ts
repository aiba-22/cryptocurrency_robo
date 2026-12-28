import { z } from "zod";

export const saveCryptocurrencyAdjustmentOrderSchema = z.object({
  symbol: z.string().min(1),
  basePrice: z.number().positive(),
  buyPriceAdjustmentRate: z.number().positive(),
  buyVolumeAdjustmentRate: z.number().positive(),
  sellPriceAdjustmentRate: z.number().positive(),
  sellVolumeAdjustmentRate: z.number().positive(),
  isEnabled: z.union([z.literal(0), z.literal(1)]),
});
