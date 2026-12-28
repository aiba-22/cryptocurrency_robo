import { z } from "zod";

export const saveLineSchema = z.object({
  channelAccessToken: z.string().min(1),
  lineUserId: z.string().min(1),
});
