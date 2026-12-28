import type { CandleInterval } from "../../../feature/automaticTrading/constants";
import { listCandleDates, pickClosedCandles } from "../../service/candles";

const at = (iso: string) => new Date(iso).getTime();
const HOUR = 3_600_000;
const candle = (openTime: number) => ({ openTime, high: 2, low: 1 });

describe("listCandleDates", () => {
  it.each<[CandleInterval, string, string[]]>([
    [
      "1hour",
      "2027-01-01T05:59:00+09:00",
      ["20261231", "20261230", "20261229"],
    ],
    [
      "1hour",
      "2027-01-01T06:00:00+09:00",
      ["20270101", "20261231", "20261230"],
    ],
    ["1day", "2027-01-01T05:59:00+09:00", ["2026", "2025", "2024"]],
    ["1month", "2027-01-01T06:00:00+09:00", ["2027", "2026", "2025"]],
  ])("%sは、朝6時を日付の境目にする（%s）", (interval, now, dates) => {
    expect(listCandleDates(interval, at(now))).toEqual(dates);
  });
});

describe("pickClosedCandles", () => {
  const now = at("2026-12-28T12:30:00Z");
  const candles = [9, 10, 11, 12].map((hour) =>
    candle(at("2026-12-28T00:00:00Z") + hour * HOUR)
  );

  it("形成中の足を除き、重複をまとめて直近の足を返す", () => {
    const result = pickClosedCandles({
      candles: [...candles, ...candles].reverse(),
      interval: "1hour",
      count: 2,
      now,
    });
    expect(result).toEqual([candles[1], candles[2]]);
  });

  it("本数が足りない場合や、データが古い場合は返さない", () => {
    const params = { candles, interval: "1hour" as const, now };
    expect(pickClosedCandles({ ...params, count: 4 })).toBeUndefined();
    expect(
      pickClosedCandles({ ...params, count: 2, now: now + 5 * HOUR })
    ).toBeUndefined();
  });

  it("1か月足は、月の長さに合わせて確定を判断する", () => {
    const params = {
      candles: [candle(at("2026-02-01T06:00:00+09:00"))],
      interval: "1month" as const,
      count: 1,
    };
    expect(
      pickClosedCandles({ ...params, now: at("2026-03-01T05:59:00+09:00") })
    ).toBeUndefined();
    expect(
      pickClosedCandles({ ...params, now: at("2026-03-01T06:00:00+09:00") })
    ).toHaveLength(1);
  });
});
