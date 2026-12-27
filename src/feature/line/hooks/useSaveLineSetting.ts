import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createLineAccount, updateLineAccount } from "../../../apiClients/line";

type LineSetting = {
  id?: number;
  channelAccessToken: string;
  lineUserId: string;
};

export const useSaveLineSetting = () => {
  const [lineSettingSaveStatus, setAlertSettingSaveStatus] = useState<string>();
  const queryClient = useQueryClient();
  const { mutate } = useMutation({
    mutationFn: async (lineSetting: LineSetting) => {
      const { id, channelAccessToken, lineUserId } = lineSetting;

      if (id) {
        return await updateLineAccount({ id, channelAccessToken, lineUserId });
      } else {
        return await createLineAccount({ channelAccessToken, lineUserId });
      }
    },
    onSuccess: () => {
      setAlertSettingSaveStatus("success");
      queryClient.invalidateQueries({ queryKey: ["findLineSetting"] });
    },
    onError: () => {
      setAlertSettingSaveStatus("systemError");
    },
  });

  return {
    saveLineSettings: mutate,
    lineSettingSaveStatus,
    setAlertSettingSaveStatus,
  };
};
