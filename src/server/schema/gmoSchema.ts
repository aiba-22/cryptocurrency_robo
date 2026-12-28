import { z } from "zod";

export const saveGmoSchema = z.object({
  apiKey: z.string().min(1),
  secretKey: z.string().min(1),
});
