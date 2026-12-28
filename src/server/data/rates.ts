import "server-only";
import GmoApiService from "../service/gmoApiService";

export type Rates = Record<
  string,
  {
    last: string;
    bid: string;
    ask: string;
    high: string;
    low: string;
    volume: string;
  }
>;

export const getRates = async (): Promise<Rates | null> => {
  const { rateList } = await new GmoApiService().fetchTradingRateList();
  if (!rateList) return null;
  return Object.fromEntries(
    rateList.map(({ symbol, last, bid, ask, high, low, volume }) => [
      symbol,
      { last, bid, ask, high, low, volume },
    ])
  );
};
