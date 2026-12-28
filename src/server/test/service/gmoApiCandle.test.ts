import axios from "axios";
import GmoApiService from "../../service/gmoApiService";

describe("GmoApiServiceのローソク足トレード用の処理", () => {
  const api = new GmoApiService({ apiKey: "key", secretKey: "secret" });
  let get: jest.SpyInstance;
  const reply = (...bodies: unknown[]) =>
    bodies.forEach((data) => get.mockResolvedValueOnce({ data }));
  const list = (...items: unknown[]) => ({ status: 0, data: { list: items } });
  const error = (message_code: string) => ({
    status: 1,
    messages: [{ message_code }],
  });

  beforeEach(() => {
    get = jest.spyOn(axios, "get");
  });
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it("約定の明細を合計する", async () => {
    reply(
      list({ side: "BUY", status: "EXPIRED", executedSize: "0.3" }),
      list(
        { size: "0.1", price: "100", fee: "1" },
        { size: "0.2", price: "200", fee: "2" }
      )
    );
    expect(await api.fetchOrderResult("abc")).toEqual({
      status: "success",
      execution: { side: "BUY", size: 0.3, amount: 50, fee: 3 },
    });
    expect(get.mock.calls[0][1].params).toEqual({ clientOrderId: "abc" });
  });

  it("約定がなければ数量を0にする", async () => {
    reply(list({ side: "BUY", status: "EXPIRED", executedSize: "0" }));
    expect(await api.fetchOrderResult("abc")).toMatchObject({
      status: "success",
      execution: { size: 0 },
    });
  });

  it.each([
    ["処理の途中", [list({ status: "ORDERED", executedSize: "0" })], "pending"],
    [
      "明細がそろっていない",
      [
        list({ status: "EXECUTED", executedSize: "0.3" }),
        list({ size: "0.1", price: "100", fee: "1" }),
      ],
      "pending",
    ],
    ["注文がない", [list()], "notFound"],
    ["存在しない注文番号", [error("ERR-5123")], "notFound"],
    ["ほかのエラー", [error("ERR-5201")], "systemError"],
  ])("%s場合は確定させない", async (_, bodies, status) => {
    reply(...bodies);
    expect(await api.fetchOrderResult("abc")).toEqual({ status });
  });

  it("足が足りなければ前の期間も取得し、取得エラーなら判断材料を返さない", async () => {
    jest.useFakeTimers({ now: new Date("2027-01-10T00:00:00Z") });
    const day = (count: number, end: string) =>
      Array.from({ length: count }, (_, i) => ({
        openTime: String(new Date(end).getTime() - i * 86_400_000),
        high: "2",
        low: "1",
      }));
    reply(
      { status: 0, data: day(9, "2027-01-08T21:00:00Z") },
      { status: 0, data: day(30, "2026-12-30T21:00:00Z") }
    );
    const { candles } = await api.fetchClosedCandles("BTC", "1day");
    expect(candles).toHaveLength(20);
    expect(get.mock.calls.map(([, { params }]) => params.date)).toEqual([
      "2027",
      "2026",
    ]);

    reply(error("ERR-5201"));
    expect(await api.fetchClosedCandles("BTC", "1day")).toEqual({
      status: "systemError",
    });

    reply(error("ERR-5207"), error("ERR-5207"), error("ERR-5207"));
    expect(await api.fetchClosedCandles("NONE", "1day")).toEqual({
      status: "nonData",
    });
  });
});
