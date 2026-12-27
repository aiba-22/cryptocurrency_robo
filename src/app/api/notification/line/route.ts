import { routeHandler } from "../../../../server/routeHandler";
import { lineNotificationSchema } from "../../../../server/schema/lineSchema";
import { sendLineNotification } from "../../../../server/useCase/sendLineNotification";

export const POST = routeHandler(async (request) => {
  const { message } = lineNotificationSchema.parse(await request.json());
  return Response.json(await sendLineNotification(message));
});
