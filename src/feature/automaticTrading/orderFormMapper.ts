import type { CryptocurrencyStaticOrderForm } from "../../components/automaticTrading/staticTrading/StaticOrderTradingForm";
import { IS_ENABLED, ORDER_TYPE, type IsEnabled } from "./constants";

export type StaticOrder = {
  symbol: string;
  targetPrice: number;
  volume: number;
  type: number;
  isEnabled: IsEnabled;
};

export const mapFormToOrderList = ({
  symbol,
  buy,
  sell,
}: CryptocurrencyStaticOrderForm): StaticOrder[] =>
  [
    { ...buy, type: ORDER_TYPE.BUY },
    { ...sell, type: ORDER_TYPE.SELL },
  ]
    // オフにした注文は、価格と数量が未入力のことがある
    .filter(
      ({ isEnabled, targetPrice, volume }) =>
        isEnabled === IS_ENABLED.TRUE ||
        (Number(targetPrice) > 0 && Number(volume) > 0)
    )
    .map(({ targetPrice, volume, type, isEnabled }) => ({
      symbol,
      targetPrice: Number(targetPrice),
      volume: Number(volume),
      type,
      isEnabled,
    }));

export const mapOrderListToFormValues = (
  orderList: StaticOrder[]
): CryptocurrencyStaticOrderForm | undefined => {
  // 片方だけを保存した場合があるため、有効な注文の通貨を優先する
  const firstOrder =
    orderList.find(({ isEnabled }) => isEnabled === IS_ENABLED.TRUE) ??
    orderList[0];
  if (!firstOrder) return undefined;

  const findConditions = (orderType: number) => {
    const order = orderList.find(({ type }) => type === orderType);
    return {
      targetPrice: order?.targetPrice,
      volume: order?.volume,
      isEnabled: order?.isEnabled ?? IS_ENABLED.FALSE,
    };
  };

  return {
    symbol: firstOrder.symbol,
    buy: findConditions(ORDER_TYPE.BUY),
    sell: findConditions(ORDER_TYPE.SELL),
  };
};
