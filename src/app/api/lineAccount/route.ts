import { routeHandler, saveResultResponse } from "../../../server/routeHandler";
import {
  createLineSchema,
  updateLineSchema,
} from "../../../server/schema/lineSchema";
import LineService from "../../../server/service/lineService";

export const GET = routeHandler(async () => {
  const result = await new LineService().findSettingStatus();
  return Response.json(result ?? null);
});

export const POST = routeHandler(async (request) => {
  const data = createLineSchema.parse(await request.json());
  return saveResultResponse(await new LineService().create(data));
});

export const PUT = routeHandler(async (request) => {
  const data = updateLineSchema.parse(await request.json());
  return saveResultResponse(await new LineService().update(data));
});
