import { OrderBuilderService } from "../../service/orderBuilderService";

const ruleList = [
  { symbol: "BTC", minOrderSize: "0.00001", sizeStep: "0.00001" },
  { symbol: "LINK", minOrderSize: "0.1", sizeStep: "0.1" },
  { symbol: "DOGE", minOrderSize: "10", sizeStep: "1" },
];

const build = ({
  symbol,
  available,
  rate = 0.5,
  rules = ruleList,
}: {
  symbol: string;
  available: number;
  rate?: number;
  rules?: typeof ruleList;
}) => {
  const params = {
    orderConditions: {
      id: 1,
      symbol,
      basePrice: 1000,
      isEnabled: 1,
      buyPriceAdjustmentRate: 0.1,
      buyVolumeAdjustmentRate: rate,
      sellPriceAdjustmentRate: 0.1,
      sellVolumeAdjustmentRate: rate,
    },
    assets: [symbol, "JPY"].map((symbol) => ({
      symbol,
      amount: available,
      available,
      conversionRate: 1,
    })),
    ruleList: rules,
  };
  const service = new OrderBuilderService();
  return {
    sell: service.buildAdjustmentSellOrder({
      ...params,
      rateList: [{ symbol, ask: "1200", bid: "1200" }],
    }),
    buy: service.buildAdjustmentBuyOrder({
      ...params,
      rateList: [{ symbol, ask: "800", bid: "800" }],
    }),
  };
};

describe("OrderBuilderServiceの可変注文", () => {
  it("売り数量が1未満でも0に丸めず、注文単位で切り捨てる", () => {
    const { sell } = build({ symbol: "BTC", available: 0.024689 });
    expect(sell).toEqual({
      symbol: "BTC",
      side: "SELL",
      price: 1200,
      size: 0.01234,
    });
  });

  it("買い数量を注文単位で切り捨てる", () => {
    // 1000円 * 0.5 / 800円 = 0.625
    const { buy } = build({ symbol: "LINK", available: 1000 });
    expect(buy).toEqual({ symbol: "LINK", side: "BUY", price: 800, size: 0.6 });
  });

  it("浮動小数点誤差で1単位少なくならない", () => {
    const { sell } = build({ symbol: "LINK", available: 0.3, rate: 1 });
    expect(sell?.size).toBe(0.3);
  });

  it("最小注文数量に満たない場合は注文しない", () => {
    const { sell } = build({ symbol: "DOGE", available: 19 });
    expect(sell).toBeUndefined();
  });

  it("取引ルールがない銘柄は注文しない", () => {
    const { buy, sell } = build({ symbol: "BTC", available: 1000, rules: [] });
    expect(buy).toBeUndefined();
    expect(sell).toBeUndefined();
  });
});
