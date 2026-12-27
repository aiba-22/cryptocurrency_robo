import { ZodError } from "zod";

const isInvalidJson = (error: unknown) =>
  (error as { name?: string } | undefined)?.name === "SyntaxError";

export const routeHandler =
  (handler: (request: Request) => Promise<Response>) =>
  async (request: Request) => {
    try {
      return await handler(request);
    } catch (error) {
      if (error instanceof ZodError || isInvalidJson(error)) {
        return Response.json({ status: "badRequest" }, { status: 400 });
      }
      console.error("API error:", error);
      return Response.json({ status: "systemError" }, { status: 500 });
    }
  };

// 保存に失敗したときに画面が成功と誤認しないよう、HTTPステータスにも反映する
export const saveResultResponse = (result: { status: string }) =>
  Response.json(result, { status: result.status === "success" ? 200 : 500 });
