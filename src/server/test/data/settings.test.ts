import { headers } from "next/headers";
import { getRates } from "../../data/rates";
import * as settings from "../../data/settings";
import CryptocurrencyAdjustmentOrderService from "../../service/cryptocurrencyAdjustmentOrderService";
import CryptocurrencyStaticOrderService from "../../service/cryptocurrencyStaticOrderService";
import GmoApiService from "../../service/gmoApiService";
import GmoService from "../../service/gmoService";
import LineService from "../../service/lineService";
import PriceAlertService from "../../service/priceAlertService";
import XService from "../../service/xService";

jest.mock("next/headers", () => ({ headers: jest.fn() }));

const setHost = (host: string) =>
  (headers as jest.Mock).mockResolvedValue(new Headers({ host }));

describe("画面用のデータ取得", () => {
  beforeEach(() => setHost("localhost:3000"));
  afterEach(() => jest.restoreAllMocks());

  it("GMOとLINEは設定済みかどうかだけを返し、キーやトークンを返さない", async () => {
    jest
      .spyOn(GmoService.prototype, "find")
      .mockResolvedValue({ id: 1, apiKey: "key", secretKey: "secret" });
    jest.spyOn(LineService.prototype, "find").mockResolvedValue({
      id: 1,
      channelAccessToken: "token",
      lineUserId: "user",
    });

    expect(await settings.isGmoConfigured()).toBe(true);
    expect(await settings.isLineConfigured()).toBe(true);
  });

  it("Xは設定済みかどうかと有効かどうかだけを返す", async () => {
    const find = jest.spyOn(XService.prototype, "find").mockResolvedValue({
      id: 1,
      clientId: "a",
      clientSecret: "b",
      isConnected: true,
      isEnabled: true,
    });
    expect(await settings.getXStatus()).toEqual({
      isConfigured: true,
      isConnected: true,
      isEnabled: true,
    });

    find.mockResolvedValue(undefined);
    expect(await settings.getXStatus()).toEqual({
      isConfigured: false,
      isConnected: false,
      isEnabled: false,
    });
  });

  it("設定がない場合を扱える", async () => {
    jest.spyOn(GmoService.prototype, "find").mockResolvedValue(undefined);
    jest.spyOn(LineService.prototype, "find").mockResolvedValue(undefined);
    jest
      .spyOn(PriceAlertService.prototype, "find")
      .mockResolvedValue(undefined);
    jest
      .spyOn(CryptocurrencyAdjustmentOrderService.prototype, "find")
      .mockResolvedValue(undefined);
    jest
      .spyOn(CryptocurrencyStaticOrderService.prototype, "list")
      .mockResolvedValue([]);

    expect(await settings.isGmoConfigured()).toBe(false);
    expect(await settings.isLineConfigured()).toBe(false);
    expect(await settings.getPriceAlert()).toBeUndefined();
    expect(await settings.getAdjustmentOrder()).toBeUndefined();
    expect(await settings.listStaticOrder()).toEqual([]);
  });

  it("価格アラートの条件を返す", async () => {
    const conditions = { isUpperLimit: true, symbol: "BTC", price: 100 };
    jest
      .spyOn(PriceAlertService.prototype, "find")
      .mockResolvedValue({ id: 1, conditions });

    expect(await settings.getPriceAlert()).toEqual(conditions);
  });

  it("外部ドメイン名でのアクセスではDBを読まない", async () => {
    setHost("evil.example:3000");
    const find = jest.spyOn(GmoService.prototype, "find");

    for (const read of [
      settings.isGmoConfigured,
      settings.isLineConfigured,
      settings.getPriceAlert,
      settings.getAdjustmentOrder,
      settings.listStaticOrder,
      settings.getXStatus,
      settings.getCandleOrder,
      () =>
        settings.getCandlePrices({ symbol: "BTC", candleInterval: "1hour" }),
      settings.getXClientId,
    ]) {
      await expect(read()).rejects.toThrow("Forbidden");
    }
    expect(find).not.toHaveBeenCalled();
  });

  it("レートを通貨ごとに返し、取得できなければnullを返す", async () => {
    const rate = {
      last: "1",
      bid: "2",
      ask: "3",
      high: "4",
      low: "5",
      volume: "6",
    };
    const fetchRates = jest
      .spyOn(GmoApiService.prototype, "fetchTradingRateList")
      .mockResolvedValue({
        status: "success",
        rateList: [{ symbol: "BTC", timestamp: "t", ...rate }],
      });
    expect(await getRates()).toEqual({ BTC: rate });

    fetchRates.mockResolvedValue({ status: "systemError" });
    expect(await getRates()).toBeNull();
  });
});
