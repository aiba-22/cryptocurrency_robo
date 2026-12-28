import "server-only";
import type { z } from "zod";
import type { saveGmoSchema } from "../schema/gmoSchema";
import type { saveLineSchema } from "../schema/lineSchema";
import { savePriceAlertSchema } from "../schema/priceAlertSchema";
import type { saveCryptocurrencyAdjustmentOrderSchema } from "../schema/cryptocurrencyAdjustmentOrderSchema";
import type { saveCryptocurrencyStaticOrderListSchema } from "../schema/cryptocurrencyStaticOrderSchema";
import CryptocurrencyAdjustmentOrderService from "../service/cryptocurrencyAdjustmentOrderService";
import CryptocurrencyStaticOrderService from "../service/cryptocurrencyStaticOrderService";
import GmoService from "../service/gmoService";
import LineService from "../service/lineService";
import PriceAlertService from "../service/priceAlertService";
import { sendLineNotification } from "../useCase/sendLineNotification";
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
  return saved
    ? service.update({ id: saved.id, ...order })
    : service.create(order);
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
