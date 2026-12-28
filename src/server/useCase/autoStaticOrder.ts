import { ORDER_TYPE } from "../service/constants";
import GmoService from "../service/gmoService";
import GmoApiService from "../service/gmoApiService";
import CryptocurrencyStaticOrderService from "../service/cryptocurrencyStaticOrderService";
import { OrderBuilderService } from "../service/orderBuilderService";
import { notifyOrder } from "./notifyOrder";

export const autoStaticOrder = async () => {
  const gmoService = new GmoService();
  const gmo = await gmoService.find();
  if (!gmo) return;

  const gmoApiService = new GmoApiService(gmo);
  const { rateList } = await gmoApiService.fetchTradingRateList();
  if (!rateList) return;

  const orderService = new CryptocurrencyStaticOrderService();
  const orderConditionList = await orderService.list();
  if (orderConditionList.length === 0) return;

  const assets = await gmoApiService.fetchAssets();
  if (!assets.data) {
    return;
  }

  const buyOrderCondition = orderConditionList.find(
    (order) => order.type === ORDER_TYPE.BUY
  );
  const sellOrderConditions = orderConditionList.find(
    (order) => order.type === ORDER_TYPE.SELL
  );

  const orderBuilderService = new OrderBuilderService();
  const buyOrder = orderBuilderService.buildStaticBuyOrder({
    conditions: buyOrderCondition,
    rateList,
    assets: assets.data,
  });
  const sellOrder = orderBuilderService.buildStaticSellOrder({
    conditions: sellOrderConditions,
    rateList,
    assets: assets.data,
  });

  const order = buyOrder || sellOrder;
  if (!order) return;

  const { symbol, side, price, size } = order;
  const { status } = await gmoApiService.order({
    symbol,
    side,
    price,
    size,
  });

  // 条件を満たす間、同じ注文が繰り返されないように無効化する
  const orderCondition = buyOrder ? buyOrderCondition : sellOrderConditions;
  let isSettingUpdateFailed = false;
  if (status === "success" && orderCondition) {
    const result = await orderService.update({
      id: orderCondition.id,
      isEnabled: 0,
    });
    isSettingUpdateFailed = result.status !== "success";
  }

  await notifyOrder({
    status,
    symbol,
    side,
    price,
    size,
    isSettingUpdateFailed,
  });
};
