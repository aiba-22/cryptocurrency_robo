import crypto from "crypto";
import {
  buildCandleOrder,
  hasSellablePosition,
} from "../service/candleOrderBuilder";
import { ORDER_SIDE } from "../service/constants";
import CryptocurrencyCandleOrderService from "../service/cryptocurrencyCandleOrderService";
import GmoApiService from "../service/gmoApiService";
import GmoService from "../service/gmoService";
import { wait } from "../wait";
import { notifyOrder } from "./notifyOrder";
import { sendLineNotification } from "./sendLineNotification";

type CandleOrder = NonNullable<
  Awaited<ReturnType<CryptocurrencyCandleOrderService["find"]>>
>;

// 送った直後は取引所に反映されていないことがあるため、届いていないと判断するまで待つ
const NOT_FOUND_GRACE = 60_000;
const RESULT_CHECK_COUNT = 3;

// メンテナンスや混雑による拒否は、止めずに次回やり直す
const TEMPORARY_ERRORS = ["ERR-5003", "ERR-5201", "ERR-5202", "ERR-5203"];
// 注文が受け付けられていないと言い切れるエラー。
// これ以外は受け付けられた可能性があるものとして、注文の状況を確認する
const REJECTED_ERRORS = [
  ...TEMPORARY_ERRORS,
  "ERR-201",
  "ERR-208",
  "ERR-635",
  "ERR-5008",
  "ERR-5009",
  "ERR-5010",
  "ERR-5011",
  "ERR-5012",
  "ERR-5014",
  "ERR-5106",
  "ERR-5111",
  "ERR-5114",
  "ERR-5121",
  "ERR-5125",
  "ERR-5126",
  "ERR-5127",
  "ERR-5207",
];

export const autoCandleOrder = async () => {
  const gmo = await new GmoService().find();
  if (!gmo) return;

  const service = new CryptocurrencyCandleOrderService();
  const order = await service.find();
  if (!order) return;

  const api = new GmoApiService(gmo);
  // 前回の注文の結果がわかるまでは、次の注文を出さない
  if (order.pendingOrderId) {
    await settleOrder({ api, service, order, orderId: order.pendingOrderId });
    return;
  }
  if (order.isEnabled !== 1) return;

  const newOrder = await decideOrder({ api, service, order });
  if (!newOrder) return;

  const orderId = crypto.randomUUID().replaceAll("-", "");
  if (!(await service.startOrder(order, orderId))) return;

  const { status, errorCode } = await api.order({
    symbol: order.symbol,
    ...newOrder,
    // 残りが板に残ると古い価格で約定するため、すぐに約定しない分は取り消す
    timeInForce: "FAK",
    clientOrderId: orderId,
  });

  if (
    status === "failure" &&
    errorCode &&
    REJECTED_ERRORS.includes(errorCode)
  ) {
    await service.finishOrder(order.id, orderId);
    if (TEMPORARY_ERRORS.includes(errorCode)) return;
    const side = newOrder.side === ORDER_SIDE.BUY ? "買い" : "売り";
    await stopWithNotice({
      service,
      order,
      reason: `${side}注文が受け付けられませんでした（${errorCode}）`,
    });
    return;
  }

  for (let i = 0; i < RESULT_CHECK_COUNT; i++) {
    await wait(1000);
    const isSettled = await settleOrder({
      api,
      service,
      order: { ...order, pendingAt: new Date() },
      orderId,
    });
    if (isSettled) return;
  }
};

const decideOrder = async ({
  api,
  service,
  order,
}: {
  api: GmoApiService;
  service: CryptocurrencyCandleOrderService;
  order: CandleOrder;
}) => {
  const [{ candles }, { rateList }, { ruleList }, assets] = await Promise.all([
    api.fetchClosedCandles(order.symbol, order.candleInterval),
    api.fetchTradingRateList(),
    api.fetchTradingRuleList(),
    api.fetchAssets(),
  ]);
  const rate = rateList?.find(({ symbol }) => symbol === order.symbol);
  const rule = ruleList?.find(({ symbol }) => symbol === order.symbol);
  if (!candles || !rate || !rule || !assets.data) return;

  const availableOf = (target: string) =>
    assets.data?.find(({ symbol }) => symbol === target)?.available ?? 0;

  // ほかの方法や手動で売られると、記録と実際の数量が合わなくなる
  if (
    hasSellablePosition(order.position, rule) &&
    availableOf(order.symbol) < order.position.size
  ) {
    await stopWithNotice({
      service,
      order,
      reason: "持っている数量が、買った記録より少なくなっています",
    });
    return;
  }

  const newOrder = buildCandleOrder({
    candles,
    rate: { ask: Number(rate.ask), bid: Number(rate.bid) },
    position: order.position,
    budget: order.budget,
    rule,
  });
  if (newOrder?.side === ORDER_SIDE.BUY && availableOf("JPY") < order.budget)
    return;
  return newOrder;
};

// 約定した分だけを記録する。結果が確定したらtrueを返す
const settleOrder = async ({
  api,
  service,
  order,
  orderId,
}: {
  api: GmoApiService;
  service: CryptocurrencyCandleOrderService;
  order: CandleOrder;
  orderId: string;
}): Promise<boolean> => {
  const result = await api.fetchOrderResult(orderId);

  if (result.status === "notFound") {
    const elapsed = Date.now() - (order.pendingAt?.getTime() ?? 0);
    if (elapsed < NOT_FOUND_GRACE) return false;
    await service.finishOrder(order.id, orderId);
    return true;
  }
  if (result.status !== "success") return false;

  const { side, size, amount, fee } = result.execution;
  // 1つも約定しなかった場合は、次回あらためて判断する
  if (size === 0) {
    await service.finishOrder(order.id, orderId);
    return true;
  }

  const isRecorded = await service.finishOrder(
    order.id,
    orderId,
    applyExecution(order.position, result.execution)
  );
  if (!isRecorded) return true;

  console.info("Candle order executed:", { side, size, amount, fee });
  await notifyOrder({
    status: "success",
    symbol: order.symbol,
    side,
    price: Number((amount / size).toFixed(3)),
    size,
    isSettingUpdateFailed: false,
    ...(side === ORDER_SIDE.SELL && {
      profit: calculateProfit(order.position, result.execution),
    }),
  });
  return true;
};

// 一部だけ売れた場合は、売れた分の支払額と比べる
const calculateProfit = (
  position: CandleOrder["position"],
  { size, amount, fee }: { size: number; amount: number; fee: number }
) => amount - fee - (position.cost * size) / position.size;

const applyExecution = (
  position: CandleOrder["position"],
  {
    side,
    size,
    amount,
    fee,
  }: { side: string; size: number; amount: number; fee: number }
) => {
  if (side === ORDER_SIDE.BUY)
    return { size: position.size + size, cost: position.cost + amount + fee };

  const rest = Number((position.size - size).toFixed(8));
  if (rest <= 0) return { size: 0, cost: 0 };
  return { size: rest, cost: (position.cost * rest) / position.size };
};

const stopWithNotice = async ({
  service,
  order,
  reason,
}: {
  service: CryptocurrencyCandleOrderService;
  order: CandleOrder;
  reason: string;
}) => {
  await service.stop(order.id);
  await sendLineNotification(
    `${order.symbol}のローソク足トレードを停止しました。${reason}。GMOコインの状況と自動取引の設定を確認してください。`
  );
};
