import "server-only";
import type { z } from "zod";
import type { saveGmoSchema } from "../schema/gmoSchema";
import type { saveLineSchema } from "../schema/lineSchema";
import { savePriceAlertSchema } from "../schema/priceAlertSchema";
import type { saveXSchema, switchXSchema } from "../schema/xSchema";
import type { saveCryptocurrencyAdjustmentOrderSchema } from "../schema/cryptocurrencyAdjustmentOrderSchema";
import type {
  candlePricesSchema,
  saveCryptocurrencyCandleOrderSchema,
} from "../schema/cryptocurrencyCandleOrderSchema";
import type { saveCryptocurrencyStaticOrderListSchema } from "../schema/cryptocurrencyStaticOrderSchema";
import CryptocurrencyAdjustmentOrderService from "../service/cryptocurrencyAdjustmentOrderService";
import CryptocurrencyCandleOrderService from "../service/cryptocurrencyCandleOrderService";
import CryptocurrencyStaticOrderService from "../service/cryptocurrencyStaticOrderService";
import {
  calculateMinBudget,
  calculatePrices,
} from "../service/candleOrderBuilder";
import GmoApiService from "../service/gmoApiService";
import GmoService from "../service/gmoService";
import LineService from "../service/lineService";
import PriceAlertService from "../service/priceAlertService";
import { exchangeCode } from "../service/xApiService";
import XService from "../service/xService";
import { sendLineNotification } from "../useCase/sendLineNotification";
import {
  TRADING_METHODS,
  type TradingMethod,
} from "../../feature/automaticTrading/constants";
import { verifyAccess } from "./access";

// 画面からのDBアクセスはすべてここを通す。
// 更新対象のidは画面から受け取らず、保存済みの設定から決める

const toIsEnabled = (value: number): 0 | 1 => (value === 1 ? 1 : 0);

export const getPriceAlert = async () => {
  await verifyAccess();
  const priceAlert = await new PriceAlertService().find();
  return savePriceAlertSchema.safeParse(priceAlert?.conditions).data;
};

export const savePriceAlert = async (
  conditions: z.output<typeof savePriceAlertSchema>
) => {
  await verifyAccess();
  const service = new PriceAlertService();
  const saved = await service.find();
  return saved
    ? service.update({ id: saved.id, conditions })
    : service.create(conditions);
};

const SUCCESS = { status: "success" };

const turnOff: Record<TradingMethod, () => Promise<{ status: string }>> = {
  static: async () => {
    const service = new CryptocurrencyStaticOrderService();
    for (const { id, isEnabled } of await service.list()) {
      if (isEnabled === 0) continue;
      const result = await service.update({ id, isEnabled: 0 });
      if (result.status !== "success") return result;
    }
    return SUCCESS;
  },
  adjustment: async () => {
    const service = new CryptocurrencyAdjustmentOrderService();
    const saved = await service.find();
    if (!saved?.isEnabled) return SUCCESS;
    return service.update({ id: saved.id, isEnabled: 0 });
  },
  candle: async () => {
    const service = new CryptocurrencyCandleOrderService();
    const saved = await service.find();
    return saved?.isEnabled ? service.stop(saved.id) : SUCCESS;
  },
};

export const disableTradingMethod = async (method: TradingMethod) => {
  await verifyAccess();
  return turnOff[method]();
};

// 自動取引の方法は1つしか有効にできない。
// 途中で失敗しても2つが同時に動かないよう、有効にする前にほかを止める
const turnOffOthers = async (method: TradingMethod) => {
  for (const other of TRADING_METHODS) {
    if (other === method) continue;
    const result = await turnOff[other]();
    if (result.status !== "success") return result;
  }
  return SUCCESS;
};

export const listStaticOrder = async () => {
  await verifyAccess();
  const orderList = await new CryptocurrencyStaticOrderService().list();
  return orderList.map(({ symbol, targetPrice, volume, type, isEnabled }) => ({
    symbol,
    targetPrice,
    volume,
    type,
    isEnabled: toIsEnabled(isEnabled),
  }));
};

export const saveStaticOrderList = async (
  orderList: z.output<typeof saveCryptocurrencyStaticOrderListSchema>
) => {
  await verifyAccess();
  const service = new CryptocurrencyStaticOrderService();
  const savedList = await service.list();

  if (orderList.some(({ isEnabled }) => isEnabled === 1)) {
    const result = await turnOffOthers("static");
    if (result.status !== "success") return result;
  }
  // 送られてこなかった注文が、有効なまま残らないようにする
  for (const { id, type } of savedList) {
    if (orderList.some((order) => order.type === type)) continue;
    const result = await service.update({ id, isEnabled: 0 });
    if (result.status !== "success") return result;
  }

  for (const order of orderList) {
    const saved = savedList.find(({ type }) => type === order.type);
    const result = saved
      ? await service.update({ id: saved.id, ...order })
      : await service.create(order);
    if (result.status !== "success") return result;
  }
  return { status: "success" };
};

export const getAdjustmentOrder = async () => {
  await verifyAccess();
  const order = await new CryptocurrencyAdjustmentOrderService().find();
  if (!order) return;
  const { id: _id, isEnabled, ...setting } = order;
  return { ...setting, isEnabled: toIsEnabled(isEnabled) };
};

export const saveAdjustmentOrder = async (
  order: z.output<typeof saveCryptocurrencyAdjustmentOrderSchema>
) => {
  await verifyAccess();
  const service = new CryptocurrencyAdjustmentOrderService();
  const saved = await service.find();
  if (order.isEnabled === 1) {
    const result = await turnOffOthers("adjustment");
    if (result.status !== "success") return result;
  }
  return saved
    ? service.update({ id: saved.id, ...order })
    : service.create(order);
};

export const getCandleOrder = async () => {
  await verifyAccess();
  const order = await new CryptocurrencyCandleOrderService().find();
  if (!order) return;
  const { symbol, candleInterval, budget, isEnabled, position } = order;
  return {
    setting: {
      symbol,
      candleInterval,
      budget,
      isEnabled: toIsEnabled(isEnabled),
    },
    positionSize: position.size,
    isPending: !!order.pendingOrderId,
  };
};

// 保存する前に確かめられるよう、画面で選んでいる足での買値と売値を返す
export const getCandlePrices = async ({
  symbol,
  candleInterval,
}: z.output<typeof candlePricesSchema>) => {
  await verifyAccess();
  const api = new GmoApiService();
  const [order, { candles }, { ruleList }] = await Promise.all([
    new CryptocurrencyCandleOrderService().find(),
    api.fetchClosedCandles(symbol, candleInterval),
    api.fetchTradingRuleList(),
  ]);
  const rule = ruleList?.find((item) => item.symbol === symbol);
  if (!candles || !rule) return null;

  const position =
    order?.symbol === symbol ? order.position : { size: 0, cost: 0 };
  const prices = calculatePrices({ candles, position, rule });
  return { ...prices, minBudget: calculateMinBudget(prices.buyPrice, rule) };
};
export type CandlePrices = Awaited<ReturnType<typeof getCandlePrices>>;

export const saveCandleOrder = async (
  setting: z.output<typeof saveCryptocurrencyCandleOrderSchema>
) => {
  await verifyAccess();
  const service = new CryptocurrencyCandleOrderService();
  const saved = await service.find();
  // 保存できないとわかっているときに、ほかの方法を止めない
  const isHeld = saved && (saved.position.size > 0 || saved.pendingOrderId);
  if (isHeld && saved.symbol !== setting.symbol)
    return { status: "positionHeld" };
  if (setting.isEnabled === 1) {
    const result = await turnOffOthers("candle");
    if (result.status !== "success") return result;
  }
  return saved ? service.update(saved.id, setting) : service.create(setting);
};

export const clearCandlePosition = async () => {
  await verifyAccess();
  const service = new CryptocurrencyCandleOrderService();
  const saved = await service.find();
  return saved ? service.clearPosition(saved.id) : { status: "systemError" };
};

// キーやトークンは画面に渡さず、設定済みかどうかだけを返す
export const isGmoConfigured = async () => {
  await verifyAccess();
  return !!(await new GmoService().find());
};

export const saveGmo = async (account: z.output<typeof saveGmoSchema>) => {
  await verifyAccess();
  const service = new GmoService();
  const saved = await service.find();
  return saved
    ? service.update({ id: saved.id, ...account })
    : service.create(account);
};

export const isLineConfigured = async () => {
  await verifyAccess();
  return !!(await new LineService().find());
};

export const saveLine = async (account: z.output<typeof saveLineSchema>) => {
  await verifyAccess();
  const service = new LineService();
  const saved = await service.find();
  return saved
    ? service.update({ id: saved.id, ...account })
    : service.create(account);
};

export const notifyLine = async (message: string) => {
  await verifyAccess();
  return sendLineNotification(message);
};

export const getXStatus = async () => {
  await verifyAccess();
  const account = await new XService().find();
  return {
    isConfigured: !!account,
    isConnected: !!account?.isConnected,
    isEnabled: !!account?.isEnabled,
  };
};

// クライアントIDは連携先のURLに載る値で、秘密ではない
export const getXClientId = async () => {
  await verifyAccess();
  return (await new XService().find())?.clientId;
};

export const saveX = async (client: z.output<typeof saveXSchema>) => {
  await verifyAccess();
  const service = new XService();
  const saved = await service.find();
  return saved
    ? service.updateClient(saved.id, client)
    : service.create(client);
};

export const connectX = async (params: {
  code: string;
  codeVerifier: string;
}) => {
  await verifyAccess();
  const service = new XService();
  const saved = await service.find();
  if (!saved) return { status: "systemError" };
  const { status, tokens } = await exchangeCode(saved, params);
  return tokens ? service.updateTokens(saved.id, tokens) : { status };
};

export const switchX = async ({
  isEnabled,
}: z.output<typeof switchXSchema>) => {
  await verifyAccess();
  const service = new XService();
  const saved = await service.find();
  if (!saved?.isConnected) return { status: "systemError" };
  return service.updateEnabled(saved.id, isEnabled);
};

export const postToX = async (text: string) => {
  await verifyAccess();
  return new XService().post(text);
};
