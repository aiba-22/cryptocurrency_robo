import { routeHandler, saveResultResponse } from "../../../server/routeHandler";
import {
  createCryptocurrencyStaticOrderSchema,
  updateCryptocurrencyStaticOrderSchema,
} from "../../../server/schema/cryptocurrencyStaticOrderSchema";
import CryptocurrencyStaticOrderService from "../../../server/service/cryptocurrencyStaticOrderService";

export const GET = routeHandler(async () => {
  const result = await new CryptocurrencyStaticOrderService().list();
  return Response.json(result);
});

export const POST = routeHandler(async (request) => {
  const data = createCryptocurrencyStaticOrderSchema.parse(await request.json());
  return saveResultResponse(await new CryptocurrencyStaticOrderService().create(data));
});

export const PUT = routeHandler(async (request) => {
  const data = updateCryptocurrencyStaticOrderSchema.parse(await request.json());
  return saveResultResponse(await new CryptocurrencyStaticOrderService().update(data));
});
