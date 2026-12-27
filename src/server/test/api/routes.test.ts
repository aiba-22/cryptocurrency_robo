import * as gmoAccount from "../../../app/api/gmoAccount/route";
import * as lineAccount from "../../../app/api/lineAccount/route";
import * as priceAlert from "../../../app/api/priceAlert/route";
import * as staticOrder from "../../../app/api/cryptocurrencyStaticOrder/route";
import * as adjustmentOrder from "../../../app/api/cryptocurrencyAdjustmentOrder/route";
import * as rateList from "../../../app/api/cryptocurrencyRateList/route";
import * as lineNotification from "../../../app/api/notification/line/route";
import GmoService from "../../service/gmoService";
import LineService from "../../service/lineService";
import PriceAlertService from "../../service/priceAlertService";
import CryptocurrencyStaticOrderService from "../../service/cryptocurrencyStaticOrderService";
import CryptocurrencyAdjustmentOrderService from "../../service/cryptocurrencyAdjustmentOrderService";
import GmoApiService from "../../service/gmoApiService";
import { sendLineNotification } from "../../useCase/sendLineNotification";

jest.mock("../../useCase/sendLineNotification");

const buildRequest = (method: string, body?: unknown) =>
  new Request("http://localhost:3000/api/test", {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

const gmo = { apiKey: "gmo_api_key", secretKey: "gmo_secret_key" };
const line = { channelAccessToken: "line_token", lineUserId: "line_user" };
const alert = {
  conditions: { isUpperLimit: true, symbol: "BTC", price: 50000 },
};
const order = {
  symbol: "BTC",
  targetPrice: 50000,
  volume: 1,
  type: 0,
  isEnabled: 1,
};
const adjustment = {
  symbol: "XRP",
  basePrice: 350.123,
  buyPriceAdjustmentRate: 0.1,
  buyVolumeAdjustmentRate: 0.1,
  sellPriceAdjustmentRate: 0.1,
  sellVolumeAdjustmentRate: 0.1,
  isEnabled: 1,
};

const saveCases = [
  ["gmoAccount", gmoAccount, GmoService, gmo, gmo],
  ["lineAccount", lineAccount, LineService, line, line],
  ["priceAlert", priceAlert, PriceAlertService, alert, alert.conditions],
  [
    "cryptocurrencyStaticOrder",
    staticOrder,
    CryptocurrencyStaticOrderService,
    order,
    order,
  ],
  [
    "cryptocurrencyAdjustmentOrder",
    adjustmentOrder,
    CryptocurrencyAdjustmentOrderService,
    adjustment,
    adjustment,
  ],
] as const;

describe("APIルート", () => {
  beforeEach(() => {
    jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe.each(saveCases)("%s", (_name, route, service, body, created) => {
    const prototype = service.prototype as unknown as Record<
      "create" | "update",
      (data: unknown) => Promise<{ status: string }>
    >;

    it("POSTは検証済みの値で作成し、200を返す", async () => {
      const create = jest
        .spyOn(prototype, "create")
        .mockResolvedValue({ status: "success" });

      const response = await route.POST(buildRequest("POST", body));

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ status: "success" });
      expect(create).toHaveBeenCalledWith(created);
    });

    it("PUTは検証済みの値で更新し、200を返す", async () => {
      const update = jest
        .spyOn(prototype, "update")
        .mockResolvedValue({ status: "success" });

      const response = await route.PUT(buildRequest("PUT", { id: 1, ...body }));

      expect(response.status).toBe(200);
      expect(update).toHaveBeenCalledWith({ id: 1, ...body });
    });

    it("保存に失敗した場合は500を返す", async () => {
      jest
        .spyOn(prototype, "create")
        .mockResolvedValue({ status: "systemError" });

      const response = await route.POST(buildRequest("POST", body));

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ status: "systemError" });
    });

    it("入力が不正な場合は保存せず400を返す", async () => {
      const create = jest.spyOn(prototype, "create");
      const update = jest.spyOn(prototype, "update");

      const post = await route.POST(buildRequest("POST", {}));
      const put = await route.PUT(buildRequest("PUT", body)); // idなし

      expect([post.status, put.status]).toEqual([400, 400]);
      expect(create).not.toHaveBeenCalled();
      expect(update).not.toHaveBeenCalled();
    });
  });

  it("JSONとして不正なリクエストは400を返す", async () => {
    const request = new Request("http://localhost:3000/api/gmoAccount", {
      method: "POST",
      body: "{",
    });
    expect((await gmoAccount.POST(request)).status).toBe(400);
  });

  it.each([
    ["gmoAccount", gmoAccount, GmoService, gmo],
    ["lineAccount", lineAccount, LineService, line],
  ] as const)(
    "%sのGETはキーやトークンを返さない",
    async (_name, route, service, secrets) => {
      jest
        .spyOn(
          service.prototype as unknown as { find: () => Promise<unknown> },
          "find"
        )
        .mockResolvedValue({ id: 1, ...secrets });

      const response = await route.GET(buildRequest("GET"));

      expect(await response.json()).toEqual({ id: 1, isConfigured: true });
    }
  );

  it("GETは設定がない場合nullを返す", async () => {
    jest.spyOn(GmoService.prototype, "find").mockResolvedValue(undefined);
    jest.spyOn(LineService.prototype, "find").mockResolvedValue(undefined);
    jest.spyOn(PriceAlertService.prototype, "find").mockResolvedValue(undefined);

    for (const route of [gmoAccount, lineAccount, priceAlert]) {
      const response = await route.GET(buildRequest("GET"));
      expect(response.status).toBe(200);
      expect(await response.json()).toBeNull();
    }
  });

  it("固定注文のGETは一覧を返す", async () => {
    const list = [{ id: 1, ...order }];
    jest
      .spyOn(CryptocurrencyStaticOrderService.prototype, "list")
      .mockResolvedValue(list);

    const response = await staticOrder.GET(buildRequest("GET"));

    expect(await response.json()).toEqual(list);
  });

  it("可変注文のGETは設定を返す", async () => {
    const setting = { id: 1, ...adjustment };
    jest
      .spyOn(CryptocurrencyAdjustmentOrderService.prototype, "find")
      .mockResolvedValue(setting);

    const response = await adjustmentOrder.GET(buildRequest("GET"));

    expect(await response.json()).toEqual(setting);
  });

  it("例外発生時は詳細を含めず500を返す", async () => {
    jest
      .spyOn(GmoService.prototype, "find")
      .mockRejectedValue(new Error("secret detail"));

    const response = await gmoAccount.GET(buildRequest("GET"));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ status: "systemError" });
  });

  it("レート一覧を返す", async () => {
    const result = { status: "nonData" as const };
    jest
      .spyOn(GmoApiService.prototype, "fetchTradingRateList")
      .mockResolvedValue(result);

    const response = await rateList.GET(buildRequest("GET"));

    expect(await response.json()).toEqual(result);
  });

  it("LINE通知の送信結果を返す", async () => {
    (sendLineNotification as jest.Mock).mockResolvedValue({
      status: "success",
    });

    const response = await lineNotification.POST(
      buildRequest("POST", { message: "test" })
    );

    expect(sendLineNotification).toHaveBeenCalledWith("test");
    expect(await response.json()).toEqual({ status: "success" });
  });
});
