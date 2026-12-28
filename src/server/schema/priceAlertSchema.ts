import { z } from "zod";

export const savePriceAlertSchema = z.object({
  isUpperLimit: z.boolean(),
  symbol: z.string().min(1),
  price: z.number().positive(),
});
