import GmoApiService from "../../service/gmoApiService";
import axios from "axios";
import crypto from "crypto";

jest.mock("axios");
jest.mock("crypto");

describe("GmoApiService", () => {
  let gmoApiService: GmoApiService;

  beforeEach(() => {
    gmoApiService = new GmoApiService({
      apiKey: "apiKey",
      secretKey: "secretKey",
    });
    jest.clearAllMocks();
  });

  describe("fetchTradingPrice", () => {
    it("APIから価格情報が取得できた場合、オブジェクトで返す", async () => {
      (axios.get as jest.Mock).mockResolvedValue({
        data: { data: [{ last: "1000" }] },
      });

      const result = await gmoApiService.fetchTradingPrice("BTC");

      expect(result).toEqual({ status: "success", price: 1000 });
    });

    it("データがなければエラーステータスで返す", async () => {
      (axios.get as jest.Mock).mockResolvedValue({
        data: { data: [] },
      });

      const result = await gmoApiService.fetchTradingPrice("BTC");

      expect(result).toEqual({ status: "nonData" });
    });
  });

  describe("fetchTradingRateList", () => {
    it("APIから全ティッカーが取得できた場合、rateList付きで返す", async () => {
      const mockData = [
        {
          symbol: "BTC",
          last: "1000",
          ask: "1010",
          bid: "990",
          high: "1100",
          low: "900",
          timestamp: "123456",
          volume: "50",
        },
      ];

      (axios.get as jest.Mock).mockResolvedValue({
        data: { data: mockData },
      });

      const result = await gmoApiService.fetchTradingRateList();

      expect(result).toEqual({ status: "success", rateList: mockData });
    });

    it("データがなければエラーステータスで返す", async () => {
      (axios.get as jest.Mock).mockResolvedValue({ data: { data: [] } });

      const result = await gmoApiService.fetchTradingRateList();

      expect(result).toEqual({ status: "nonData" });
    });
  });

  describe("fetchAssets", () => {
    it("資産情報が取得できた場合、データを返す", async () => {
      const mockHmac = {
        update: jest.fn().mockReturnThis(),
        digest: jest.fn().mockReturnValue("signature"),
      };
      (crypto.createHmac as jest.Mock).mockReturnValue(mockHmac);

      (axios.get as jest.Mock).mockResolvedValue({
        data: {
          status: 0,
          data: [
            {
              amount: "1.5",
              available: "1.0",
              conversionRate: "5000000",
              symbol: "BTC",
            },
          ],
        },
      });

      const result = await gmoApiService.fetchAssets();

      expect(result).toEqual({
        status: "success",
        data: [
          {
            amount: 1.5,
            available: 1,
            conversionRate: 5000000,
            symbol: "BTC",
          },
        ],
      });
    });
  });

  describe("fetchTradingRuleList", () => {
    it("取引ルールが取得できた場合、ruleList付きで返す", async () => {
      const ruleList = [
        { symbol: "BTC", minOrderSize: "0.00001", sizeStep: "0.00001" },
      ];
      (axios.get as jest.Mock).mockResolvedValue({ data: { data: ruleList } });

      const result = await gmoApiService.fetchTradingRuleList();

      expect(result).toEqual({ status: "success", ruleList });
    });

    it("通信に失敗した場合、systemErrorを返す", async () => {
      (axios.get as jest.Mock).mockRejectedValue(new Error());

      const result = await gmoApiService.fetchTradingRuleList();

      expect(result).toEqual({ status: "systemError" });
    });
  });

  describe("order", () => {
    it("価格と数量を指数表記にせず文字列で送る", async () => {
      (crypto.createHmac as jest.Mock).mockReturnValue({
        update: jest.fn().mockReturnThis(),
        digest: jest.fn().mockReturnValue("signed"),
      });
      (axios.post as jest.Mock).mockResolvedValue({ data: { status: 0 } });

      await gmoApiService.order({
        symbol: "BTC",
        side: "BUY",
        price: 15000000,
        size: 0.00001,
      });

      const body = JSON.parse((axios.post as jest.Mock).mock.calls[0][1]);
      expect(body).toMatchObject({ price: "15000000", size: "0.00001" });
    });

    it("注文成功時に'success'を返す", async () => {
      const mockHmac = {
        update: jest.fn().mockReturnThis(),
        digest: jest.fn().mockReturnValue("signed"),
      };
      (crypto.createHmac as jest.Mock).mockReturnValue(mockHmac);

      (axios.post as jest.Mock).mockResolvedValue({ data: { status: 0 } });

      const result = await gmoApiService.order({
        symbol: "BTC",
        side: "BUY",
        price: 1000,
        size: 0.01,
      });

      expect(result).toEqual({ status: "success" });
    });

    it("注文失敗時に'failure'を返す", async () => {
      (axios.post as jest.Mock).mockResolvedValue({ data: { status: 1 } });

      const result = await gmoApiService.order({
        symbol: "BTC",
        side: "SELL",
        price: 900,
        size: 0.02,
      });

      expect(result).toEqual({ status: "failure" });
    });
  });
});
