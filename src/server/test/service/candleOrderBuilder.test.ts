import {
  buildCandleOrder,
  calculateBuySize,
  calculateMinBudget,
  calculatePrices,
} from "../../service/candleOrderBuilder";

const rule = {
  symbol: "BTC",
  minOrderSize: "0.001",
  maxOrderSize: "5",
  sizeStep: "0.001",
  tickSize: "1",
  takerFee: "0.0005",
};
// 値幅は1000〜2000。買値は1200、売値は1800になる
const candles = [
  { openTime: 1, high: 2000, low: 1500 },
  { openTime: 2, high: 1600, low: 1000 },
];
const none = { size: 0, cost: 0 };
const base = { candles, position: none, budget: 1000, rule };

describe("buildCandleOrder", () => {
  it("買値以下になったら、手数料を含めて予算に収まる数量を買う", () => {
    const order = buildCandleOrder({ ...base, rate: { ask: 1200, bid: 1199 } });
    expect(order).toEqual({ side: "BUY", price: 1200, size: 0.832 });
    expect(order!.price * order!.size * 1.0005).toBeLessThanOrEqual(1000);
  });

  it.each([
    ["買値より高い", { ask: 1201, bid: 1200 }],
    ["価格がない", { ask: 0, bid: 0 }],
    ["価格が不正", { ask: NaN, bid: NaN }],
  ])("%s場合は買わない", (_, rate) => {
    expect(buildCandleOrder({ ...base, rate })).toBeUndefined();
  });

  it("予算が最小注文数量に足りなければ買わない", () => {
    expect(
      buildCandleOrder({ ...base, budget: 1, rate: { ask: 1100, bid: 1099 } })
    ).toBeUndefined();
  });

  it("最低購入額ちょうどなら、最小注文数量を買える", () => {
    const minBudget = calculateMinBudget(1_234_567, rule);
    const buy = (budget: number) =>
      calculateBuySize({ budget, price: 1_234_567, rule });
    expect(buy(minBudget)).toBe(0.001);
    expect(buy(minBudget - 1)).toBeUndefined();
  });

  it("持っている間は安くなっても買い足さず、売値以上で全部売る", () => {
    const position = { size: 0.5, cost: 600 };
    expect(
      buildCandleOrder({ ...base, position, rate: { ask: 1000, bid: 999 } })
    ).toBeUndefined();
    expect(
      buildCandleOrder({ ...base, position, rate: { ask: 1801, bid: 1800 } })
    ).toEqual({ side: "SELL", price: 1800, size: 0.5 });
  });

  it("相場全体が下がって売値が買った価格を下回っても、損する価格では売らない", () => {
    const position = { size: 0.5, cost: 1500 }; // 1枚あたり3000円で購入
    expect(
      buildCandleOrder({ ...base, position, rate: { ask: 3001, bid: 3000 } })
    ).toBeUndefined();

    const { breakEvenPrice } = calculatePrices({ candles, position, rule });
    const order = buildCandleOrder({
      ...base,
      position,
      rate: { ask: breakEvenPrice, bid: breakEvenPrice },
    });
    expect(order).toEqual({ side: "SELL", price: breakEvenPrice, size: 0.5 });
  });

  it("どんな価格と数量でも、手数料を引いた売却額が支払額を下回らない", () => {
    for (let i = 1; i <= 2000; i++) {
      const size = Number(((i % 977) * 0.001 + 0.001).toFixed(3));
      const cost = i * 7.31;
      const { sellPrice } = calculatePrices({
        candles,
        position: { size, cost },
        rule,
      });
      const amount = sellPrice * size;
      expect(amount - Math.ceil(amount * 0.0005)).toBeGreaterThanOrEqual(
        cost - 1e-6
      );
    }
  });

  it("売れない端数だけが残っている場合は、次の買いに進む", () => {
    expect(
      buildCandleOrder({
        ...base,
        position: { size: 0.0005, cost: 1 },
        rate: { ask: 1100, bid: 1099 },
      })?.side
    ).toBe("BUY");
  });
});
