import { routeHandler, saveResultResponse } from "../../../server/routeHandler";
import {
  createCryptocurrencyAdjustmentOrderSchema,
  updateCryptocurrencyAdjustmentOrderSchema,
} from "../../../server/schema/cryptocurrencyAdjustmentOrderSchema";
import CryptocurrencyAdjustmentOrderService from "../../../server/service/cryptocurrencyAdjustmentOrderService";

export const GET = routeHandler(async () => {
  const result = await new CryptocurrencyAdjustmentOrderService().find();
  return Response.json(result ?? null);
});

export const POST = routeHandler(async (request) => {
  const data = createCryptocurrencyAdjustmentOrderSchema.parse(await request.json());
  return saveResultResponse(await new CryptocurrencyAdjustmentOrderService().create(data));
});

export const PUT = routeHandler(async (request) => {
  const data = updateCryptocurrencyAdjustmentOrderSchema.parse(await request.json());
  return saveResultResponse(await new CryptocurrencyAdjustmentOrderService().update(data));
});
