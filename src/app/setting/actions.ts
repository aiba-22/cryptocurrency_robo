"use server";

import type { z } from "zod";
import { t } from "@/i18n/server";
import * as data from "@/server/data/settings";
import { runSaveAction } from "@/server/runSaveAction";
import { saveGmoSchema } from "@/server/schema/gmoSchema";
import { saveLineSchema } from "@/server/schema/lineSchema";
import { saveXSchema, switchXSchema } from "@/server/schema/xSchema";

export const saveGmo = async (input: z.input<typeof saveGmoSchema>) =>
  runSaveAction(saveGmoSchema, input, data.saveGmo);

export const saveLine = async (input: z.input<typeof saveLineSchema>) =>
  runSaveAction(saveLineSchema, input, data.saveLine);

export const sendTestNotification = async () => {
  try {
    return await data.notifyLine(t("line.form.testMessage"));
  } catch (error) {
    console.error("Notification action error:", error);
    return { status: "systemError" };
  }
};

export const saveX = async (input: z.input<typeof saveXSchema>) =>
  runSaveAction(saveXSchema, input, data.saveX);

export const switchX = async (input: z.input<typeof switchXSchema>) =>
  runSaveAction(switchXSchema, input, data.switchX);

export const postTestDiary = async () => {
  try {
    return await data.postToX(t("x.form.testMessage"));
  } catch (error) {
    console.error("X test post error:", (error as Error)?.name);
    return { status: "systemError" };
  }
};
