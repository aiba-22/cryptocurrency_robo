import { routeHandler } from "../../../server/routeHandler";
import GmoApiService from "../../../server/service/gmoApiService";

export const GET = routeHandler(async () => {
  return Response.json(await new GmoApiService().fetchTradingRateList());
});
