import { routeHandler, saveResultResponse } from "../../../server/routeHandler";
import {
  createGmoSchema,
  updateGmoSchema,
} from "../../../server/schema/gmoSchema";
import GmoService from "../../../server/service/gmoService";

export const GET = routeHandler(async () => {
  const result = await new GmoService().findSettingStatus();
  return Response.json(result ?? null);
});

export const POST = routeHandler(async (request) => {
  const data = createGmoSchema.parse(await request.json());
  return saveResultResponse(await new GmoService().create(data));
});

export const PUT = routeHandler(async (request) => {
  const data = updateGmoSchema.parse(await request.json());
  return saveResultResponse(await new GmoService().update(data));
});
