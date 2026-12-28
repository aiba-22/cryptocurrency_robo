import { ORDER_SIDE } from "../service/constants";
import { buildOrderMessage } from "./buildOrderMessage";
import { postQuailDiary } from "./postQuailDiary";
import { sendLineNotification } from "./sendLineNotification";

// 失敗や確認が必要な結果も届くよう、LINEを先に送る。
// 売るのは得をしたときだけという前提で、Xには成功した売り注文だけを投稿する
export const notifyOrder = async (
  result: Parameters<typeof buildOrderMessage>[0]
) => {
  try {
    await sendLineNotification(buildOrderMessage(result));
  } finally {
    if (result.status === "success" && result.side === ORDER_SIDE.SELL) {
      await postQuailDiary(result.symbol);
    }
  }
};
