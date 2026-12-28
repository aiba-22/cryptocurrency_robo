import "server-only";
import type { z } from "zod";
import type { saveGmoSchema } from "../schema/gmoSchema";
import type { saveLineSchema } from "../schema/lineSchema";
import { savePriceAlertSchema } from "../schema/priceAlertSchema";
import type { saveXSchema, switchXSchema } from "../schema/xSchema";
import type { saveCryptocurrencyAdjustmentOrderSchema } from "../schema/cryptocurrencyAdjustmentOrderSchema";
import type { saveCryptocurrencyStaticOrderListSchema } from "../schema/cryptocurrencyStaticOrderSchema";
import CryptocurrencyAdjustmentOrderService from "../service/cryptocurrencyAdjustmentOrderService";
import CryptocurrencyStaticOrderService from "../service/cryptocurrencyStaticOrderService";
import GmoService from "../service/gmoService";
import LineService from "../service/lineService";
import PriceAlertService from "../service/priceAlertService";
import { exchangeCode } from "../service/xApiService";
import XService from "../service/xService";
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
