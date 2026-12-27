import axios from "axios";

export const findLineAccount = async (): Promise<
  | {
      id: number;
      isConfigured: boolean;
    }
  | null
> => {
  const response = await axios.get(`/api/lineAccount`);
  return response.data;
};

export const createLineAccount = async (request: {
  channelAccessToken: string;
  lineUserId: string;
}): Promise<string> => {
  const result = await axios.post(
    "/api/lineAccount",
    request
  );
  return result.data;
};

export const updateLineAccount = async (request: {
  id: number;
  channelAccessToken: string;
  lineUserId: string;
}): Promise<string> => {
  const result = await axios.put(
    "/api/lineAccount",
    request
  );
  return result.data;
};

export const sendLineNotification = async (
  message: string
): Promise<{
  status: "success" | "tooManyRequests" | "badRequest" | "systemError";
}> => {
  const result = await axios.post(
    "/api/notification/line",
    { message }
  );
  return result.data;
};
