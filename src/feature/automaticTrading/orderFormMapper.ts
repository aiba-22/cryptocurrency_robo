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
  ].map(({ targetPrice, volume, type, isEnabled }) => ({
    symbol,
    targetPrice: Number(targetPrice),
    volume: Number(volume),
    type,
    isEnabled,
  }));

export const mapOrderListToFormValues = (
  orderList: StaticOrder[]
): CryptocurrencyStaticOrderForm | undefined => {
  const [firstOrder] = orderList;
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
