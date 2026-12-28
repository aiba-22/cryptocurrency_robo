import { ORDER_SIDE } from "./constants";
import type { Candle } from "./candles";

export const CANDLE_COUNT = 20;
// 直近の値幅のうち、下から20%を買値、上から20%を売値にする
const EDGE_RATE = 0.2;
// 手数料の端数処理で赤字にならないよう、1円の余裕を持たせる
const FEE_ROUNDING_MARGIN = 1;

export type TradingRule = {
  symbol: string;
  minOrderSize: string;
  maxOrderSize: string;
  sizeStep: string;
  tickSize: string;
  takerFee: string;
};

export type Position = { size: number; cost: number };

// 0.3 / 0.1 = 2.999... のような浮動小数点誤差で1単位ずれるのを防ぐ
const roundToStep = (value: number, step: string, round: "floor" | "ceil") => {
  const count = value / Number(step);
  const decimals = step.split(".")[1]?.length ?? 0;
  const steps =
    round === "floor" ? Math.floor(count + 1e-9) : Math.ceil(count - 1e-9);
  return Number((steps * Number(step)).toFixed(decimals));
};

export const hasSellablePosition = (position: Position, rule: TradingRule) =>
  position.size >= Number(rule.minOrderSize);

export const calculatePrices = ({
  candles,
  position,
  rule,
}: {
  candles: Candle[];
  position: Position;
  rule: TradingRule;
}) => {
  const high = Math.max(...candles.map((candle) => candle.high));
  const low = Math.min(...candles.map((candle) => candle.low));
  const edge = (high - low) * EDGE_RATE;

  // 売った後に手数料を引いても、買ったときの支払額を下回らない価格
  const breakEvenPrice =
    position.size > 0
      ? roundToStep(
          (position.cost + FEE_ROUNDING_MARGIN) /
            (position.size * (1 - Number(rule.takerFee))),
          rule.tickSize,
          "ceil"
        )
      : 0;

  return {
    buyPrice: roundToStep(low + edge, rule.tickSize, "floor"),
    sellPrice: Math.max(
      roundToStep(high - edge, rule.tickSize, "ceil"),
      breakEvenPrice
    ),
    breakEvenPrice,
  };
};

export const calculateMinBudget = (price: number, rule: TradingRule) =>
  Math.ceil(Number(rule.minOrderSize) * price * (1 + Number(rule.takerFee)));

export const calculateBuySize = ({
  budget,
  price,
  rule,
}: {
  budget: number;
  price: number;
  rule: TradingRule;
}): number | undefined => {
  const size = Math.min(
    roundToStep(
      budget / (price * (1 + Number(rule.takerFee))),
      rule.sizeStep,
      "floor"
    ),
    Number(rule.maxOrderSize)
  );
  return size >= Number(rule.minOrderSize) ? size : undefined;
};

// 相場の価格ではなく計算した価格で指値を出す。
// 注文の直前に相場が動いても、買値より高く買うことや、売値より安く売ることがない
export const buildCandleOrder = ({
  candles,
  rate,
  position,
  budget,
  rule,
}: {
  candles: Candle[];
  rate: { ask: number; bid: number };
  position: Position;
  budget: number;
  rule: TradingRule;
}) => {
  const { buyPrice, sellPrice } = calculatePrices({ candles, position, rule });

  if (hasSellablePosition(position, rule)) {
    if (!(rate.bid >= sellPrice)) return;
    const size = Math.min(position.size, Number(rule.maxOrderSize));
    return { side: ORDER_SIDE.SELL, price: sellPrice, size };
  }

  if (!(rate.ask > 0 && rate.ask <= buyPrice)) return;
  const size = calculateBuySize({ budget, price: buyPrice, rule });
  return size ? { side: ORDER_SIDE.BUY, price: buyPrice, size } : undefined;
};
