import type { CandleInterval } from "../../feature/automaticTrading/constants";

export type Candle = { openTime: number; high: number; low: number };

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

// GMOコインの日付は、日本時間の朝6時（UTCの21時）に切り替わる
const DAY_OFFSET = 3 * HOUR;

const LENGTH: Record<Exclude<CandleInterval, "1month">, number> = {
  "1hour": HOUR,
  "4hour": 4 * HOUR,
  "1day": DAY,
  "1week": 7 * DAY,
};

const closeTime = (interval: CandleInterval, openTime: number) => {
  if (interval !== "1month") return openTime + LENGTH[interval];
  const date = new Date(openTime + DAY_OFFSET);
  return (
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1) - DAY_OFFSET
  );
};

// 新しい順に、APIのdateに指定する値を返す。1時間足だけは日ごと、ほかは年ごと
export const listCandleDates = (interval: CandleInterval, now: number) => {
  const tradingDay = now + DAY_OFFSET;
  if (interval === "1hour")
    return [0, 1, 2].map((daysAgo) =>
      new Date(tradingDay - daysAgo * DAY)
        .toISOString()
        .slice(0, 10)
        .replaceAll("-", "")
    );
  const year = new Date(tradingDay).getUTCFullYear();
  return [0, 1, 2].map((yearsAgo) => String(year - yearsAgo));
};

// 形成中の足は値が変わり続けるため、確定した足だけを使う。
// 本数が足りない場合や、データが古い場合は判断できないので何も返さない
export const pickClosedCandles = ({
  candles,
  interval,
  count,
  now,
}: {
  candles: Candle[];
  interval: CandleInterval;
  count: number;
  now: number;
}): Candle[] | undefined => {
  const closed = [
    ...new Map(candles.map((candle) => [candle.openTime, candle])).values(),
  ]
    .filter(({ openTime }) => closeTime(interval, openTime) <= now)
    .sort((a, b) => a.openTime - b.openTime)
    .slice(-count);
  if (closed.length < count) return;

  const lastClose = closeTime(interval, closed[count - 1].openTime);
  const nextClose = closeTime(interval, lastClose);
  const isStale = now > closeTime(interval, nextClose);
  return isStale ? undefined : closed;
};
