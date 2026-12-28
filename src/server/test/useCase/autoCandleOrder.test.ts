import CryptocurrencyCandleOrderService from "../../service/cryptocurrencyCandleOrderService";
import GmoApiService from "../../service/gmoApiService";
import GmoService from "../../service/gmoService";
import { autoCandleOrder } from "../../useCase/autoCandleOrder";
import { notifyOrder } from "../../useCase/notifyOrder";
import { sendLineNotification } from "../../useCase/sendLineNotification";

jest.mock("../../service/cryptocurrencyCandleOrderService");
jest.mock("../../service/gmoApiService");
jest.mock("../../service/gmoService");
jest.mock("../../useCase/notifyOrder");
jest.mock("../../useCase/sendLineNotification");
jest.mock("../../wait");

const order = {
  id: 1,
  symbol: "BTC",
  candleInterval: "1day",
  budget: 1000,
  isEnabled: 1,
  position: { size: 0, cost: 0 },
  pendingOrderId: null,
  pendingAt: null,
};
const holding = { size: 0.5, cost: 600 };
const executed = (side: string, size: number, amount: number, fee: number) => ({
  status: "success",
  execution: { side, size, amount, fee },
});

describe("autoCandleOrder", () => {
  const service = {
    find: jest.fn(),
    startOrder: jest.fn(),
    finishOrder: jest.fn(),
    stop: jest.fn(),
  };
  const api = {
    fetchClosedCandles: jest.fn(),
    fetchTradingRateList: jest.fn(),
    fetchTradingRuleList: jest.fn(),
    fetchAssets: jest.fn(),
    order: jest.fn(),
    fetchOrderResult: jest.fn(),
  };
  const setRate = (ask: string, bid: string) =>
    api.fetchTradingRateList.mockResolvedValue({
      rateList: [{ symbol: "BTC", ask, bid }],
    });
  const setAssets = (JPY: number, BTC: number) =>
    api.fetchAssets.mockResolvedValue({
      data: [
        { symbol: "JPY", available: JPY },
        { symbol: "BTC", available: BTC },
      ],
    });

  beforeEach(() => {
    jest.resetAllMocks();
    jest.spyOn(console, "info").mockImplementation(() => {});
    (CryptocurrencyCandleOrderService as jest.Mock).mockReturnValue(service);
    (GmoApiService as jest.Mock).mockReturnValue(api);
    (GmoService as jest.Mock).mockReturnValue({
      find: async () => ({ id: 1 }),
    });
    service.find.mockResolvedValue(order);
    service.startOrder.mockResolvedValue(true);
    service.finishOrder.mockResolvedValue(true);
    // 買値は1200、売値は1800
    api.fetchClosedCandles.mockResolvedValue({
      candles: [{ openTime: 1, high: 2000, low: 1000 }],
    });
    api.fetchTradingRuleList.mockResolvedValue({
      ruleList: [
        {
          symbol: "BTC",
          minOrderSize: "0.001",
          maxOrderSize: "5",
          sizeStep: "0.001",
          tickSize: "1",
          takerFee: "0.0005",
        },
      ],
    });
    setRate("1100", "1099");
    setAssets(5000, 0.5);
    api.order.mockResolvedValue({ status: "success" });
  });

  it("注文を記録してから買い、実際の約定額と手数料を記録する", async () => {
    api.fetchOrderResult.mockResolvedValue(executed("BUY", 0.8, 880, 1));

    await autoCandleOrder();

    const orderId = service.startOrder.mock.calls[0][1];
    expect(orderId).toMatch(/^[0-9a-f]{32}$/);
    expect(service.startOrder.mock.invocationCallOrder[0]).toBeLessThan(
      api.order.mock.invocationCallOrder[0]
    );
    expect(api.order).toHaveBeenCalledWith({
      symbol: "BTC",
      side: "BUY",
      price: 1200,
      size: 0.832,
      timeInForce: "FAK",
      clientOrderId: orderId,
    });
    expect(service.finishOrder).toHaveBeenCalledWith(1, orderId, {
      size: 0.8,
      cost: 881,
    });
    expect(notifyOrder).toHaveBeenCalledWith(
      expect.objectContaining({ side: "BUY", price: 1100, size: 0.8 })
    );
    expect((notifyOrder as jest.Mock).mock.calls[0][0]).not.toHaveProperty(
      "profit"
    );
  });

  it("売値以上になったら売り、一部だけ売れた場合は残りの支払額を引き継ぐ", async () => {
    service.find.mockResolvedValue({ ...order, position: holding });
    setRate("1901", "1900");
    api.fetchOrderResult.mockResolvedValue(executed("SELL", 0.1, 190, 1));

    await autoCandleOrder();

    expect(api.order).toHaveBeenCalledWith(
      expect.objectContaining({ side: "SELL", price: 1800, size: 0.5 })
    );
    expect(service.finishOrder).toHaveBeenCalledWith(1, expect.any(String), {
      size: 0.4,
      cost: 480,
    });
    // 190円の売却額から、手数料1円と、売れた分の支払額120円を引く
    expect(notifyOrder).toHaveBeenCalledWith(
      expect.objectContaining({ side: "SELL", profit: 69 })
    );
  });

  it("結果のわからない注文がある間は、結果の確認だけを行う", async () => {
    service.find.mockResolvedValue({
      ...order,
      isEnabled: 0,
      pendingOrderId: "old",
      pendingAt: new Date(),
    });
    api.fetchOrderResult.mockResolvedValueOnce({ status: "systemError" });
    await autoCandleOrder();
    api.fetchOrderResult.mockResolvedValueOnce({ status: "notFound" });
    await autoCandleOrder();
    expect(service.finishOrder).not.toHaveBeenCalled();

    api.fetchOrderResult.mockResolvedValueOnce(executed("BUY", 0.5, 600, 0));
    await autoCandleOrder();
    expect(service.finishOrder).toHaveBeenCalledWith(1, "old", holding);
    expect(api.order).not.toHaveBeenCalled();
  });

  it("時間がたっても取引所にない注文は、出なかったものとして片付ける", async () => {
    service.find.mockResolvedValue({
      ...order,
      pendingOrderId: "old",
      pendingAt: new Date(Date.now() - 120_000),
    });
    api.fetchOrderResult.mockResolvedValue({ status: "notFound" });
    await autoCandleOrder();
    expect(service.finishOrder).toHaveBeenCalledWith(1, "old");
    expect(notifyOrder).not.toHaveBeenCalled();
  });

  it("通信エラーで結果が不明なら、記録を残して次回に確認する", async () => {
    api.order.mockResolvedValue({ status: "systemError" });
    api.fetchOrderResult.mockResolvedValue({ status: "notFound" });
    await autoCandleOrder();
    expect(service.finishOrder).not.toHaveBeenCalled();
    expect(service.stop).not.toHaveBeenCalled();
  });

  it("ほかの処理が先に結果を記録していたら、二重に通知しない", async () => {
    api.fetchOrderResult.mockResolvedValue(executed("BUY", 0.8, 880, 1));
    service.finishOrder.mockResolvedValue(false);
    await autoCandleOrder();
    expect(notifyOrder).not.toHaveBeenCalled();
  });

  it("注文が拒否されたら停止して知らせ、メンテナンス中なら次回に回す", async () => {
    api.order.mockResolvedValue({ status: "failure", errorCode: "ERR-5201" });
    await autoCandleOrder();
    expect(service.finishOrder).toHaveBeenCalledTimes(1);
    expect(service.stop).not.toHaveBeenCalled();

    api.order.mockResolvedValue({ status: "failure", errorCode: "ERR-201" });
    await autoCandleOrder();
    expect(service.stop).toHaveBeenCalledWith(1);
    expect(sendLineNotification).toHaveBeenCalledTimes(1);
    expect(api.fetchOrderResult).not.toHaveBeenCalled();
  });

  it("持っている数量が記録より少なければ、注文せずに停止する", async () => {
    service.find.mockResolvedValue({ ...order, position: holding });
    setRate("1901", "1900");
    setAssets(5000, 0.4);
    await autoCandleOrder();
    expect(api.order).not.toHaveBeenCalled();
    expect(service.stop).toHaveBeenCalledWith(1);
  });

  it.each<[string, () => void]>([
    ["無効", () => service.find.mockResolvedValue({ ...order, isEnabled: 0 })],
    ["残高不足", () => setAssets(999, 0)],
    ["足を取得できない", () => api.fetchClosedCandles.mockResolvedValue({})],
    ["直前に設定が変わった", () => service.startOrder.mockResolvedValue(false)],
  ])("%s場合は注文しない", async (_, arrange) => {
    arrange();
    await autoCandleOrder();
    expect(api.order).not.toHaveBeenCalled();
  });
});
