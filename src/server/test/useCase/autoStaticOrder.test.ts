import GmoApiService from "../../service/gmoApiService";
import GmoService from "../../service/gmoService";
import LineService from "../../service/lineService";
import LineApiService from "../../service/lineApiService";
import { ORDER_SIDE, ORDER_TYPE } from "../../service/constants";
import CryptocurrencyStaticOrderService from "../../service/cryptocurrencyStaticOrderService";
import { autoStaticOrder } from "../../useCase/autoStaticOrder";

jest.mock("../../service/cryptocurrencyStaticOrderService");
jest.mock("../../service/gmoService");
jest.mock("../../service/gmoApiService");
jest.mock("../../service/lineService");
jest.mock("../../service/lineApiService");
jest.mock("../../useCase/postQuailDiary");

const buyCondition = {
  id: 1,
  type: ORDER_TYPE.BUY,
  symbol: "BTC",
  targetPrice: 5000,
  volume: 1,
  isEnabled: 1,
};
const sellCondition = {
  id: 2,
  type: ORDER_TYPE.SELL,
  symbol: "BTC",
  targetPrice: 6000,
  volume: 1,
  isEnabled: 1,
};

const buildRateList = ({ ask, bid }: { ask: string; bid: string }) => ({
  status: "success",
  rateList: [
    {
      symbol: "BTC",
      last: ask,
      ask,
      bid,
      high: "",
      low: "",
      timestamp: "",
      volume: "",
    },
  ],
});

describe("autoStaticOrder", () => {
  const mockList = jest.fn();
  const mockUpdate = jest.fn();
  const mockFetchTradingRateList = jest.fn();
  const mockFetchAssets = jest.fn();
  const mockGmoFind = jest.fn();
  const mockLineFind = jest.fn();
  const mockOrder = jest.fn();
  const mockSendMessage = jest.fn();

  beforeEach(() => {
    jest.resetAllMocks();

    (CryptocurrencyStaticOrderService as jest.Mock).mockImplementation(() => ({
      list: mockList,
      update: mockUpdate,
    }));
    (GmoService as jest.Mock).mockImplementation(() => ({
      find: mockGmoFind,
    }));
    (GmoApiService as jest.Mock).mockImplementation(() => ({
      fetchTradingRateList: mockFetchTradingRateList,
      fetchAssets: mockFetchAssets,
      order: mockOrder,
    }));
    (LineService as jest.Mock).mockImplementation(() => ({
      find: mockLineFind,
    }));
    (LineApiService as jest.Mock).mockImplementation(() => ({
      sendMessage: mockSendMessage,
    }));

    // 既定では買い条件を満たす状態にし、各テストで必要な部分だけ上書きする
    mockGmoFind.mockResolvedValue({
      id: 1,
      apiKey: "testApiKey",
      secretKey: "testSecretKey",
    });
    mockFetchTradingRateList.mockResolvedValue(
      buildRateList({ ask: "4900", bid: "4890" })
    );
    mockList.mockResolvedValue([buyCondition, sellCondition]);
    mockFetchAssets.mockResolvedValue({
      status: "success",
      data: [
        { symbol: "JPY", amount: 10000, available: 10000, conversionRate: 1 },
        { symbol: "BTC", amount: 2, available: 2, conversionRate: 4900 },
      ],
    });
    mockOrder.mockResolvedValue({ status: "success" });
    mockUpdate.mockResolvedValue({ status: "success" });
    mockLineFind.mockResolvedValue({
      id: 1,
      lineUserId: "testUserId",
      channelAccessToken: "testChannelAccessToken",
    });
  });

  const expectNoOrder = () => {
    expect(mockOrder).not.toHaveBeenCalled();
    expect(mockSendMessage).not.toHaveBeenCalled();
  };

  it("注文設定がないときは何もしない", async () => {
    mockList.mockResolvedValue([]);

    await autoStaticOrder();

    expectNoOrder();
  });

  it("Gmo設定がないときは何もしない", async () => {
    mockGmoFind.mockResolvedValue(undefined);

    await autoStaticOrder();

    expect(mockFetchTradingRateList).not.toHaveBeenCalled();
    expectNoOrder();
  });

  it("レート取得失敗で何もしない", async () => {
    mockFetchTradingRateList.mockResolvedValue({ status: "systemError" });

    await autoStaticOrder();

    expectNoOrder();
  });

  it("資産取得失敗で何もしない", async () => {
    mockFetchAssets.mockResolvedValue({ status: "systemError" });

    await autoStaticOrder();

    expectNoOrder();
  });

  it("BUY条件を満たす場合、買い注文をしてLINEに通知する", async () => {
    await autoStaticOrder();

    expect(mockOrder).toHaveBeenCalledTimes(1);
    expect(mockOrder).toHaveBeenCalledWith({
      symbol: "BTC",
      side: ORDER_SIDE.BUY,
      price: 4900,
      size: 1,
    });
    expect(mockSendMessage).toHaveBeenCalledTimes(1);
  });

  it("SELL条件を満たす場合、売り注文をしてLINEに通知する", async () => {
    mockFetchTradingRateList.mockResolvedValue(
      buildRateList({ ask: "6110", bid: "6100" })
    );

    await autoStaticOrder();

    expect(mockOrder).toHaveBeenCalledTimes(1);
    expect(mockOrder).toHaveBeenCalledWith({
      symbol: "BTC",
      side: ORDER_SIDE.SELL,
      price: 6100,
      size: 1,
    });
    expect(mockSendMessage).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["failure", "失敗しました"],
    ["systemError", "確認できませんでした"],
  ])("注文結果が%sの場合、成功とは通知しない", async (status, expected) => {
    mockOrder.mockResolvedValue({ status });

    await autoStaticOrder();

    expect(mockUpdate).not.toHaveBeenCalled();
    expect(mockSendMessage).toHaveBeenCalledTimes(1);
    expect(mockSendMessage).toHaveBeenCalledWith(
      expect.stringContaining(expected)
    );
  });

  it("買い注文の成功後、買いの設定だけを無効にする", async () => {
    await autoStaticOrder();

    expect(mockUpdate).toHaveBeenCalledTimes(1);
    expect(mockUpdate).toHaveBeenCalledWith({ id: 1, isEnabled: 0 });
  });

  it("売り注文の成功後、売りの設定だけを無効にする", async () => {
    mockFetchTradingRateList.mockResolvedValue(
      buildRateList({ ask: "6110", bid: "6100" })
    );

    await autoStaticOrder();

    expect(mockUpdate).toHaveBeenCalledTimes(1);
    expect(mockUpdate).toHaveBeenCalledWith({ id: 2, isEnabled: 0 });
  });

  it("設定の無効化に失敗した場合、設定の確認を促す", async () => {
    mockUpdate.mockResolvedValue({ status: "systemError" });

    await autoStaticOrder();

    expect(mockSendMessage).toHaveBeenCalledWith(
      expect.stringContaining("設定の更新に失敗しました")
    );
  });

  it("注文条件を満たさない場合は何もしない", async () => {
    mockFetchTradingRateList.mockResolvedValue(
      buildRateList({ ask: "5510", bid: "5500" })
    );

    await autoStaticOrder();

    expectNoOrder();
  });

  it("注文設定が無効の場合は何もしない", async () => {
    mockList.mockResolvedValue([{ ...buyCondition, isEnabled: 0 }]);

    await autoStaticOrder();

    expectNoOrder();
  });
});
