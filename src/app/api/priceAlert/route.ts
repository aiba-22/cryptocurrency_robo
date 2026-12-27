import { routeHandler, saveResultResponse } from "../../../server/routeHandler";
import {
  createPriceAlertSchema,
  updatePriceAlertSchema,
} from "../../../server/schema/priceAlertSchema";
import PriceAlertService from "../../../server/service/priceAlertService";

export const GET = routeHandler(async () => {
  const result = await new PriceAlertService().find();
  return Response.json(result ?? null);
});

export const POST = routeHandler(async (request) => {
  const { conditions } = createPriceAlertSchema.parse(await request.json());
  return saveResultResponse(await new PriceAlertService().create(conditions));
});

export const PUT = routeHandler(async (request) => {
  const data = updatePriceAlertSchema.parse(await request.json());
  return saveResultResponse(await new PriceAlertService().update(data));
});
