export const ORDER_TYPE = { BUY: 0, SELL: 1 } as const;
export const IS_ENABLED = { TRUE: 1, FALSE: 0 } as const;
export type IsEnabled = (typeof IS_ENABLED)[keyof typeof IS_ENABLED];

export const CANDLE_INTERVALS = [
  "1hour",
  "4hour",
  "1day",
  "1week",
  "1month",
] as const;
export type CandleInterval = (typeof CANDLE_INTERVALS)[number];

export const TRADING_METHODS = ["static", "adjustment", "candle"] as const;
export type TradingMethod = (typeof TRADING_METHODS)[number];
