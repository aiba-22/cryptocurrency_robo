import "server-only";
import { refresh } from "next/cache";
import type { ZodType } from "zod";

// Server Actionは直接POSTもできるため、型に頼らず必ず入力を検証する
export const runSaveAction = async <T>(
  schema: ZodType<T>,
  input: unknown,
  save: (data: T) => Promise<{ status: string }>
) => {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { status: "badRequest" };

  try {
    const { status } = await save(parsed.data);
    // 失敗時に再描画すると入力中の内容を失うことがあるため、成功時だけ行う
    if (status === "success") refresh();
    return { status };
  } catch (error) {
    console.error("Save action error:", error);
    return { status: "systemError" };
  }
};
