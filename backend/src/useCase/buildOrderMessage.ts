import { ORDER_SIDE } from "../service/constants";

export const buildOrderMessage = ({
  status,
  symbol,
  side,
  price,
  size,
  isSettingUpdateFailed,
}: {
  status: string;
  symbol: string;
  side: string;
  price: number;
  size: number;
  isSettingUpdateFailed: boolean;
}) => {
  const orderType = side === ORDER_SIDE.BUY ? "買い" : "売り";
  const order = `${symbol}の${orderType}注文（${price}円, ${size}枚）`;

  if (status === "success" && isSettingUpdateFailed)
    return `${order}を行いましたが、設定の更新に失敗しました。同じ注文が繰り返される可能性があるため、自動売買の設定を確認してください。`;
  if (status === "success") return `${order}を行いました。`;
  if (status === "failure") return `${order}に失敗しました。`;
  // 通信エラーなどでは、取引所側で注文が受け付けられている可能性がある
  return `${order}の結果を確認できませんでした。GMOコインの注文状況を確認してください。`;
};
