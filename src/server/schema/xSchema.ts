import { z } from "zod";

// コピーしたときに混ざりやすい前後の空白は取り除く
const key = z.string().trim().min(1).max(255);

export const saveXSchema = z.object({ clientId: key, clientSecret: key });

export const switchXSchema = z.object({ isEnabled: z.boolean() });
