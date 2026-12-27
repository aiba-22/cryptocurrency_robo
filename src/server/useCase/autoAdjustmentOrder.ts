import GmoService from "../service/gmoService";
import GmoApiService from "../service/gmoApiService";
import LineService from "../service/lineService";
import LineApiService from "../service/lineApiService";
import CryptocurrencyAdjustmentOrderService from "../service/cryptocurrencyAdjustmentOrderService";
import { OrderBuilderService } from "../service/orderBuilderService";
import { buildOrderMessage } from "./buildOrderMessage";

export const autoAdjustmentOrder = async () => {
  const gmoService = new GmoService();
  const gmo = await gmoService.find();
  if (!gmo?.apiKey || !gmo?.secretKey) return;

  const gmoApiService = new GmoApiService(gmo);
  const { rateList } = await gmoApiService.fetchTradingRateList();
  if (!rateList) return;

  const orderService = new CryptocurrencyAdjustmentOrderService();
  const orderConditions = await orderService.find();
  if (!orderConditions) return;

  const assets = await gmoApiService.fetchAssets();
  if (assets.status !== "success" || !assets.data) {
    return;
  }

  const { ruleList } = await gmoApiService.fetchTradingRuleList();
  if (!ruleList) return;

  const orderBuilderService = new OrderBuilderService();
  const adjustmentBuyOrder = orderBuilderService.buildAdjustmentBuyOrder({
    orderConditions,
    rateList,
    assets: assets.data,
    ruleList,
  });

  const adjustmentSellOrder = orderBuilderService.buildAdjustmentSellOrder({
    orderConditions,
    rateList,
    assets: assets.data,
    ruleList,
  });
  const adjustmentOrder = adjustmentBuyOrder || adjustmentSellOrder;
  if (!adjustmentOrder) return;

  const { symbol, side, price, size } = adjustmentOrder;
  const { status } = await gmoApiService.order({
    symbol,
    side,
    price,
    size,
  });

  let isSettingUpdateFailed = false;
  if (status === "success") {
    const result = await orderService.update({
      id: orderConditions.id,
      symbol: orderConditions.symbol,
      basePrice: price,
    });
    isSettingUpdateFailed = result.status !== "success";
  }

  const lineService = new LineService();
  const line = await lineService.find();
  if (!line?.channelAccessToken || !line?.lineUserId) return;

  const lineApiService = new LineApiService(line);
  await lineApiService.sendMessage(
    buildOrderMessage({
      status,
      symbol,
      side,
      price,
      size,
      isSettingUpdateFailed,
    })
  );
};
