import { headers } from "next/headers";
import { getWallet } from "../../data/wallet";
import GmoApiService from "../../service/gmoApiService";
import GmoService from "../../service/gmoService";

jest.mock("next/headers", () => ({ headers: jest.fn() }));

const setHost = (host: string) =>
  (headers as jest.Mock).mockResolvedValue(new Headers({ host }));

const asset = (symbol: string, amount: number, conversionRate: number) => ({
  symbol,
  amount,
  available: amount,
  conversionRate,
});

describe("getWallet", () => {
  let find: jest.SpyInstance;
  let fetchAssets: jest.SpyInstance;

  beforeEach(() => {
    setHost("localhost:3000");
    find = jest
      .spyOn(GmoService.prototype, "find")
      .mockResolvedValue({ id: 1, apiKey: "key", secretKey: "secret" });
    fetchAssets = jest.spyOn(GmoApiService.prototype, "fetchAssets");
  });
  afterEach(() => jest.restoreAllMocks());

  it("持っているものだけを、日本円、金額の大きい順に並べて合計する", async () => {
    fetchAssets.mockResolvedValue({
      status: "success",
      data: [
        asset("BTC", 0, 8000000),
        asset("XRP", 10, 120),
        { ...asset("JPY", 1000, 1), available: 400 },
        asset("SOL", 0.5, 20000),
      ],
    });

    expect(await getWallet()).toEqual({
      status: "success",
      total: 12200,
      assets: [
        { symbol: "JPY", amount: 1000, available: 400, value: 1000 },
        { symbol: "SOL", amount: 0.5, available: 0.5, value: 10000 },
        { symbol: "XRP", amount: 10, available: 10, value: 1200 },
      ],
    });
  });

  it("キーがなければ、GMOコインに問い合わせない", async () => {
    find.mockResolvedValue(undefined);
    expect(await getWallet()).toEqual({ status: "missingKey" });
    expect(fetchAssets).not.toHaveBeenCalled();
  });

  it("残高を取得できなければ、空の残高ではなく失敗を返す", async () => {
    fetchAssets.mockResolvedValue({ status: "systemError" });
    expect(await getWallet()).toEqual({ status: "systemError" });
  });

  it("自分のPC以外からは見られない", async () => {
    setHost("example.com");
    await expect(getWallet()).rejects.toThrow("Forbidden");
    expect(find).not.toHaveBeenCalled();
  });
});
