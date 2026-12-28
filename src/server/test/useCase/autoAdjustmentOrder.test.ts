import GmoApiService from "../../service/gmoApiService";
import GmoService from "../../service/gmoService";
import LineService from "../../service/lineService";
import LineApiService from "../../service/lineApiService";
import CryptocurrencyAdjustmentOrderService from "../../service/cryptocurrencyAdjustmentOrderService";
import { autoAdjustmentOrder } from "../../useCase/autoAdjustmentOrder";

jest.mock("../../service/cryptocurrencyAdjustmentOrderService");
jest.mock("../../service/gmoService");
jest.mock("../../service/gmoApiService");
jest.mock("../../service/lineService");
jest.mock("../../service/lineApiService");
jest.mock("../../useCase/postQuailDiary");

describe("autoAdjustmentOrder", () => {
  const mockUpdate = jest.fn();
  const mockOrder = jest.fn();
  const mockSendMessage = jest.fn();
  const mockFetchTradingRuleList = jest.fn();

  beforeEach(() => {
    jest.resetAllMocks();

    (GmoService as jest.Mock).mockImplementation(() => ({
      find: async () => ({ id: 1, apiKey: "key", secretKey: "secret" }),
    }));
    (GmoApiService as jest.Mock).mockImplementation(() => ({
      fetchTradingRateList: async () => ({
        status: "success",
        rateList: [{ symbol: "BTC", ask: "800", bid: "790" }],
      }),
      fetchAssets: async () => ({
        status: "success",
        data: [
          { symbol: "JPY", amount: 100, available: 100, conversionRate: 1 },
        ],
      }),
      fetchTradingRuleList: mockFetchTradingRuleList,
      order: mockOrder,
    }));
    (CryptocurrencyAdjustmentOrderService as jest.Mock).mockImplementation(
      () => ({
        find: async () => ({
          id: 1,
          symbol: "BTC",
          basePrice: 1000,
          isEnabled: 1,
          buyPriceAdjustmentRate: 0.1,
          buyVolumeAdjustmentRate: 0.5,
          sellPriceAdjustmentRate: 0.1,
          sellVolumeAdjustmentRate: 0.5,
        }),
        update: mockUpdate,
      })
    );
    (LineService as jest.Mock).mockImplementation(() => ({
      find: async () => ({
        id: 1,
        lineUserId: "user",
        channelAccessToken: "token",
      }),
    }));
    (LineApiService as jest.Mock).mockImplementation(() => ({
      sendMessage: mockSendMessage,
    }));
    mockUpdate.mockResolvedValue({ status: "success" });
    mockFetchTradingRuleList.mockResolvedValue({
      status: "success",
      ruleList: [
        { symbol: "BTC", minOrderSize: "0.00001", sizeStep: "0.00001" },
      ],
    });
  });

  it("注文成功時、基準価格を更新して通知する", async () => {
    mockOrder.mockResolvedValue({ status: "success" });

    await autoAdjustmentOrder();

    expect(mockOrder).toHaveBeenCalledWith({
      symbol: "BTC",
      side: "BUY",
      price: 800,
      size: 0.0625,
    });
    expect(mockUpdate).toHaveBeenCalledWith({
      id: 1,
      symbol: "BTC",
      basePrice: 800,
    });
    expect(mockSendMessage).toHaveBeenCalledWith(
      expect.stringContaining("行いました")
    );
  });

  it.each([
    ["failure", "失敗しました"],
    ["systemError", "確認できませんでした"],
  ])(
    "注文結果が%sの場合、基準価格を更新せずに通知する",
    async (status, expected) => {
      mockOrder.mockResolvedValue({ status });

      await autoAdjustmentOrder();

      expect(mockUpdate).not.toHaveBeenCalled();
      expect(mockSendMessage).toHaveBeenCalledWith(
        expect.stringContaining(expected)
      );
    }
  );

  it("基準価格の更新に失敗した場合、設定の確認を促す", async () => {
    mockOrder.mockResolvedValue({ status: "success" });
    mockUpdate.mockResolvedValue({ status: "systemError" });

    await autoAdjustmentOrder();

    expect(mockSendMessage).toHaveBeenCalledWith(
      expect.stringContaining("設定の更新に失敗しました")
    );
  });

  it("取引ルールが取得できない場合は注文しない", async () => {
    mockFetchTradingRuleList.mockResolvedValue({ status: "systemError" });

    await autoAdjustmentOrder();

    expect(mockOrder).not.toHaveBeenCalled();
  });
});
