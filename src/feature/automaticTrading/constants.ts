export const ORDER_TYPE = { BUY: 0, SELL: 1 } as const;
export const IS_ENABLED = { TRUE: 1, FALSE: 0 } as const;
export type IsEnabled = (typeof IS_ENABLED)[keyof typeof IS_ENABLED];
