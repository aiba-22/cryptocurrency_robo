import {
  mapFormToOrderList,
  mapOrderListToFormValues,
} from "../../feature/automaticTrading/orderFormMapper";

describe("orderFormMapper", () => {
  const on = { targetPrice: 100, volume: 1, isEnabled: 1 } as const;

  it("オフで未入力の注文は送らず、入力済みなら残す", () => {
    const types = (sell: object) =>
      mapFormToOrderList({
        symbol: "BTC",
        buy: on,
        sell: { isEnabled: 0, ...sell },
      }).map(({ type }) => type);
    expect(types({})).toEqual([0]);
    expect(types({ targetPrice: 200, volume: 1 })).toEqual([0, 1]);
  });

  it("通貨が食い違う場合は、有効な注文の通貨を表示する", () => {
    const form = mapOrderListToFormValues([
      { ...on, symbol: "BTC", type: 0, isEnabled: 0 },
      { ...on, symbol: "ETH", type: 1 },
    ]);
    expect(form?.symbol).toBe("ETH");
  });
});
