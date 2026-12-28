import { refresh } from "next/cache";
import { headers } from "next/headers";
import {
  disableTradingMethod,
  saveAdjustmentOrder,
  saveCandleOrder,
  saveStaticOrderList,
} from "../../../app/automaticTrading/actions";
import { savePriceAlert } from "../../../app/priceAlert/actions";
import {
  postTestDiary,
  saveGmo,
  saveLine,
  saveX,
  sendTestNotification,
  switchX,
} from "../../../app/setting/actions";
import CryptocurrencyAdjustmentOrderService from "../../service/cryptocurrencyAdjustmentOrderService";
import CryptocurrencyCandleOrderService from "../../service/cryptocurrencyCandleOrderService";
import CryptocurrencyStaticOrderService from "../../service/cryptocurrencyStaticOrderService";
import GmoService from "../../service/gmoService";
import LineService from "../../service/lineService";
import PriceAlertService from "../../service/priceAlertService";
import XService from "../../service/xService";
import { sendLineNotification } from "../../useCase/sendLineNotification";

jest.mock("next/cache", () => ({ refresh: jest.fn() }));
jest.mock("next/headers", () => ({ headers: jest.fn() }));
jest.mock("../../useCase/sendLineNotification");
jest.mock("../../db/prismaClient", () => ({}));

const setHost = (host: string) =>
  (headers as jest.Mock).mockResolvedValue(new Headers({ host }));

const gmo = { apiKey: "gmo_api_key", secretKey: "gmo_secret_key" };
const line = { channelAccessToken: "line_token", lineUserId: "line_user" };
const x = { clientId: "x_id", clientSecret: "x_secret" };
const alert = { isUpperLimit: true, symbol: "BTC", price: 50000 };
const adjustment = {
  symbol: "XRP",
  basePrice: 350.123,
  buyPriceAdjustmentRate: 0.1,
  buyVolumeAdjustmentRate: 0.1,
  sellPriceAdjustmentRate: 0.1,
  sellVolumeAdjustmentRate: 0.1,
  isEnabled: 1,
} as const;

type Service = Record<"find" | "create" | "update", () => Promise<unknown>>;

const cases = [
  ["GMO", saveGmo, GmoService, gmo, gmo],
  ["LINE", saveLine, LineService, line, line],
  [
    "価格アラート",
    savePriceAlert,
    PriceAlertService,
    alert,
    { conditions: alert },
  ],
  [
    "可変注文",
    saveAdjustmentOrder,
    CryptocurrencyAdjustmentOrderService,
    adjustment,
    adjustment,
  ],
] as const;

const buy = {
  symbol: "BTC",
  targetPrice: 100,
  volume: 1,
  type: 0,
  isEnabled: 1,
} as const;
const sell = { ...buy, targetPrice: 200, type: 1 } as const;

describe("Server Actions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setHost("localhost:3000");
    jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });
  // 有効にするときは、ほかの方法の設定も確認される
  beforeEach(() => {
    jest
      .spyOn(CryptocurrencyStaticOrderService.prototype, "list")
      .mockResolvedValue([]);
    jest
      .spyOn(CryptocurrencyAdjustmentOrderService.prototype, "find")
      .mockResolvedValue(undefined);
    jest
      .spyOn(CryptocurrencyCandleOrderService.prototype, "find")
      .mockResolvedValue(undefined);
  });

  describe.each(cases)("%s", (_name, action, service, input, updated) => {
    const save = action as (input: unknown) => Promise<{ status: string }>;
    const mock = (saved: unknown, status = "success") => {
      const prototype = service.prototype as unknown as Service;
      return {
        find: jest.spyOn(prototype, "find").mockResolvedValue(saved),
        create: jest.spyOn(prototype, "create").mockResolvedValue({ status }),
        update: jest.spyOn(prototype, "update").mockResolvedValue({ status }),
      };
    };

    it("未設定なら作成し、画面を更新する", async () => {
      const { create, update } = mock(undefined);

      expect(await save(input)).toEqual({ status: "success" });

      expect(create).toHaveBeenCalledWith(input);
      expect(update).not.toHaveBeenCalled();
      expect(refresh).toHaveBeenCalledTimes(1);
    });

    it("設定済みなら、渡されたidを無視して保存済みの行を更新する", async () => {
      const { create, update } = mock({ id: 7 });

      await save({ ...input, id: 99 });

      expect(update).toHaveBeenCalledWith({ id: 7, ...updated });
      expect(create).not.toHaveBeenCalled();
    });

    it("保存に失敗した場合は結果を返し、画面を更新しない", async () => {
      mock(undefined, "systemError");

      expect(await save(input)).toEqual({ status: "systemError" });
      expect(refresh).not.toHaveBeenCalled();
    });

    it("入力が不正な場合は保存しない", async () => {
      const { find, create } = mock(undefined);

      expect(await save({})).toEqual({ status: "badRequest" });
      expect(find).not.toHaveBeenCalled();
      expect(create).not.toHaveBeenCalled();
    });

    it("外部ドメイン名でのアクセスでは保存しない", async () => {
      setHost("evil.example:3000");
      const { find, create } = mock(undefined);

      expect(await save(input)).toEqual({ status: "systemError" });
      expect(find).not.toHaveBeenCalled();
      expect(create).not.toHaveBeenCalled();
    });

    it("例外の詳細を返さない", async () => {
      mock(undefined).find.mockRejectedValue(new Error("secret detail"));

      expect(await save(input)).toEqual({ status: "systemError" });
    });
  });

  describe("固定注文", () => {
    const prototype = CryptocurrencyStaticOrderService.prototype;

    it("売買の種類ごとに、保存済みなら更新し、なければ作成する", async () => {
      jest.spyOn(prototype, "list").mockResolvedValue([{ id: 5, ...sell }]);
      const create = jest
        .spyOn(prototype, "create")
        .mockResolvedValue({ status: "success" });
      const update = jest
        .spyOn(prototype, "update")
        .mockResolvedValue({ status: "success" });

      expect(await saveStaticOrderList([buy, sell])).toEqual({
        status: "success",
      });

      expect(create.mock.calls).toEqual([[buy]]);
      expect(update.mock.calls).toEqual([[{ id: 5, ...sell }]]);
      expect(refresh).toHaveBeenCalledTimes(1);
    });

    it("片方の保存に失敗したら成功にしない", async () => {
      jest.spyOn(prototype, "list").mockResolvedValue([]);
      jest
        .spyOn(prototype, "create")
        .mockResolvedValueOnce({ status: "systemError" })
        .mockResolvedValue({ status: "success" });

      expect(await saveStaticOrderList([buy, sell])).toEqual({
        status: "systemError",
      });
    });

    it("片方でも不正な入力があれば、どちらも保存しない", async () => {
      const list = jest.spyOn(prototype, "list");

      expect(
        await saveStaticOrderList([buy, { ...sell, volume: Number.NaN }])
      ).toEqual({ status: "badRequest" });
      expect(list).not.toHaveBeenCalled();
    });
  });

  describe("自動取引の方法は1つだけ有効にする", () => {
    const calls: string[] = [];
    const setup = (offStatus = "success") => {
      calls.length = 0;
      const record =
        (name: string, status = "success") =>
        async (...args: unknown[]) => {
          const isOff = JSON.stringify(args).includes('"isEnabled":0');
          calls.push(`${name}:${isOff ? "off" : "save"}`);
          return { status: isOff ? offStatus : status };
        };
      const staticOrder = CryptocurrencyStaticOrderService.prototype;
      const adjustmentOrder = CryptocurrencyAdjustmentOrderService.prototype;
      const candleOrder = CryptocurrencyCandleOrderService.prototype;
      jest.spyOn(staticOrder, "list").mockResolvedValue([
        { id: 1, ...buy },
        { id: 2, ...sell, isEnabled: 0 },
      ]);
      jest.spyOn(staticOrder, "update").mockImplementation(record("static"));
      jest
        .spyOn(adjustmentOrder, "find")
        .mockResolvedValue({ id: 1, ...adjustment });
      jest
        .spyOn(adjustmentOrder, "update")
        .mockImplementation(record("adjustment"));
      jest.spyOn(candleOrder, "find").mockResolvedValue({
        id: 1,
        ...candle,
        position: { size: 1, cost: 1 },
        pendingOrderId: null,
        pendingAt: null,
      });
      jest.spyOn(candleOrder, "update").mockImplementation(record("candle"));
      jest.spyOn(candleOrder, "stop").mockImplementation(async () => {
        calls.push("candle:off");
        return { status: offStatus };
      });
    };
    const candle = {
      symbol: "BTC",
      candleInterval: "1day",
      budget: 1000,
      isEnabled: 1,
    } as const;

    it("ほかの方法を先にオフにしてから保存する", async () => {
      setup();
      await saveCandleOrder(candle);
      expect(calls).toEqual(["static:off", "adjustment:off", "candle:save"]);

      setup();
      await saveAdjustmentOrder(adjustment);
      expect(calls).toEqual(["static:off", "candle:off", "adjustment:save"]);

      setup();
      await saveStaticOrderList([buy]);
      expect(calls).toEqual([
        "adjustment:off",
        "candle:off",
        "static:off", // 送られなかった売り注文
        "static:save",
      ]);
    });

    it("ほかの方法をオフにできなければ、有効にしない", async () => {
      setup("systemError");
      expect(await saveCandleOrder(candle)).toEqual({ status: "systemError" });
      expect(calls).toEqual(["static:off"]);
    });

    it("持っている通貨と違う通貨には変えられず、ほかの方法も止めない", async () => {
      setup();
      expect(await saveCandleOrder({ ...candle, symbol: "ETH" })).toEqual({
        status: "positionHeld",
      });
      expect(calls).toEqual([]);
    });

    it("指定した方法だけをオフにする", async () => {
      setup();
      await disableTradingMethod("static");
      expect(calls).toEqual(["static:off"]);
      expect(await disableTradingMethod("other" as "static")).toEqual({
        status: "badRequest",
      });
    });
  });

  describe("Xへの投稿", () => {
    const account = { id: 3, isConnected: true, isEnabled: false, ...x };
    const success = { status: "success" };

    it("クライアントを新規作成または更新する", async () => {
      const find = jest
        .spyOn(XService.prototype, "find")
        .mockResolvedValue(undefined);
      const create = jest
        .spyOn(XService.prototype, "create")
        .mockResolvedValue(success);
      const update = jest
        .spyOn(XService.prototype, "updateClient")
        .mockResolvedValue(success);

      expect(await saveX(x)).toEqual(success);
      expect(create).toHaveBeenCalledWith(x);

      find.mockResolvedValue(account);
      expect(await saveX(x)).toEqual(success);
      expect(update).toHaveBeenCalledWith(3, x);
    });

    it("連携済みのときだけ有効にできる", async () => {
      const find = jest
        .spyOn(XService.prototype, "find")
        .mockResolvedValue(account);
      const update = jest
        .spyOn(XService.prototype, "updateEnabled")
        .mockResolvedValue(success);

      expect(await switchX({ isEnabled: true })).toEqual(success);
      expect(update).toHaveBeenCalledWith(3, true);

      find.mockResolvedValue({ ...account, isConnected: false });
      expect(await switchX({ isEnabled: true })).toEqual({
        status: "systemError",
      });
      expect(update).toHaveBeenCalledTimes(1);
    });

    it("外部ドメイン名でのアクセスでは投稿しない", async () => {
      setHost("evil.example");
      const post = jest.spyOn(XService.prototype, "post");

      expect(await postTestDiary()).toEqual({ status: "systemError" });
      expect(post).not.toHaveBeenCalled();
    });
  });

  describe("LINEのテスト通知", () => {
    it("決まった文言を送り、結果を返す", async () => {
      (sendLineNotification as jest.Mock).mockResolvedValue({
        status: "success",
      });

      expect(await sendTestNotification()).toEqual({ status: "success" });
      expect(sendLineNotification).toHaveBeenCalledWith("通知テスト");
    });

    it("外部ドメイン名でのアクセスでは送らない", async () => {
      setHost("evil.example");

      expect(await sendTestNotification()).toEqual({ status: "systemError" });
      expect(sendLineNotification).not.toHaveBeenCalled();
    });
  });
});
