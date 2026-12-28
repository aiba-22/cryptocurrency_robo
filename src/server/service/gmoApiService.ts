import axios from "axios";
import crypto from "crypto";
import type { CandleInterval } from "../../feature/automaticTrading/constants";
import { CANDLE_COUNT, type TradingRule } from "./candleOrderBuilder";
import { listCandleDates, pickClosedCandles, type Candle } from "./candles";

const BASE_PUBLIC = "https://api.coin.z.com/public";
const BASE_PRIVATE = "https://api.coin.z.com/private";

type Execution = { side: string; size: number; amount: number; fee: number };

// 0.00001が"1e-5"のような指数表記になるのを避けて文字列にする
const toDecimalString = (value: number) =>
  value.toFixed(8).replace(/\.?0+$/, "");

export default class GmoApiService {
  private apiKey?: string;
  private secretKey?: string;

  constructor(params?: { apiKey?: string; secretKey?: string }) {
    this.apiKey = params?.apiKey;
    this.secretKey = params?.secretKey;
  }

  async fetchTradingPrice(
    symbol: string
  ): Promise<{ status: string; price?: number }> {
    const path = `/v1/ticker?symbol=${symbol}`;
    try {
      const result = await axios.get(BASE_PUBLIC + path);
      if (!result?.data?.data.length) return { status: "nonData" };
      return { status: "success", price: Number(result.data.data[0].last) };
    } catch (error) {
      return { status: "systemError" };
    }
  }

  async fetchTradingRateList(): Promise<{
    status: "success" | "systemError" | "nonData";
    rateList?: {
      ask: string;
      bid: string;
      high: string;
      last: string;
      low: string;
      symbol: string;
      timestamp: string;
      volume: string;
    }[];
  }> {
    const path = `/v1/ticker?symbol=`;
    try {
      const result = await axios.get(BASE_PUBLIC + path);
      if (result?.data?.data.length === 0) return { status: "nonData" };
      return { status: "success", rateList: result?.data?.data };
    } catch (error) {
      return { status: "systemError" };
    }
  }

  async fetchTradingRuleList(): Promise<{
    status: "success" | "systemError" | "nonData";
    ruleList?: TradingRule[];
  }> {
    try {
      const result = await axios.get(BASE_PUBLIC + "/v1/symbols");
      if (!result?.data?.data?.length) return { status: "nonData" };
      return { status: "success", ruleList: result.data.data };
    } catch (error) {
      return { status: "systemError" };
    }
  }

  async fetchClosedCandles(
    symbol: string,
    interval: CandleInterval
  ): Promise<{ status: string; candles?: Candle[] }> {
    const now = Date.now();
    const candles: Candle[] = [];
    try {
      for (const date of listCandleDates(interval, now)) {
        const { data } = await axios.get(BASE_PUBLIC + "/v1/klines", {
          params: { symbol, interval, date },
          timeout: 10_000,
        });
        // 切り替わった直後の日や、取扱開始前の年は見つからない
        const isNotFound = data?.messages?.[0]?.message_code === "ERR-5207";
        if (data?.status !== 0 && !isNotFound) return { status: "systemError" };

        for (const { openTime, high, low } of data.data ?? [])
          candles.push({
            openTime: Number(openTime),
            high: Number(high),
            low: Number(low),
          });
        const closed = pickClosedCandles({
          candles,
          interval,
          count: CANDLE_COUNT,
          now,
        });
        if (closed) return { status: "success", candles: closed };
      }
      return { status: "nonData" };
    } catch {
      return { status: "systemError" };
    }
  }

  private generateHeaders(method: "GET" | "POST", path: string, body = "") {
    if (!this.apiKey || !this.secretKey) {
      return;
    }
    const timestamp = Date.now().toString();
    const text = timestamp + method + path + body;
    const sign = crypto
      .createHmac("sha256", this.secretKey)
      .update(text)
      .digest("hex");

    return {
      "API-KEY": this.apiKey,
      "API-TIMESTAMP": timestamp,
      "API-SIGN": sign,
    };
  }

  async fetchAssets(): Promise<{
    status: "success" | "systemError" | "missingKey";
    data?: {
      amount: number;
      available: number;
      conversionRate: number;
      symbol: string;
    }[];
  }> {
    if (!this.apiKey || !this.secretKey) {
      return { status: "missingKey" };
    }

    const path = "/v1/account/assets";
    const headers = this.generateHeaders("GET", path);

    try {
      const response = await axios.get(BASE_PRIVATE + path, { headers });
      if (!response?.data) {
        return { status: "systemError" };
      }
      const convertedData = response.data.data.map((item: any) => ({
        amount: parseFloat(item.amount),
        available: parseFloat(item.available),
        conversionRate: parseFloat(item.conversionRate),
        symbol: item.symbol,
      }));

      return {
        status: "success",
        data: convertedData,
      };
    } catch (error) {
      return { status: "systemError" };
    }
  }

  async order({
    symbol,
    side,
    price,
    size,
    timeInForce = "FAS",
    clientOrderId,
  }: {
    symbol: string;
    side: string;
    price: number;
    size: number;
    timeInForce?: "FAS" | "FAK";
    clientOrderId?: string;
  }): Promise<{
    status: "success" | "failure" | "missingKey" | "systemError";
    errorCode?: string;
  }> {
    if (!this.apiKey || !this.secretKey) {
      return {
        status: "missingKey",
      };
    }
    const path = "/v1/order";
    const body = JSON.stringify({
      symbol,
      side,
      executionType: "LIMIT",
      timeInForce,
      price: toDecimalString(price),
      size: toDecimalString(size),
      clientOrderId,
    });
    const headers = this.generateHeaders("POST", path, body);
    try {
      const result = await axios.post(BASE_PRIVATE + path, body, { headers });
      if (result?.data?.status === 0) return { status: "success" };
      const errorCode = result?.data?.messages?.[0]?.message_code;
      return { status: "failure", errorCode };
    } catch (error) {
      return {
        status: "systemError",
      };
    }
  }

  // 注文が終わっていて、約定の明細がすべてそろった場合だけsuccessを返す
  async fetchOrderResult(
    clientOrderId: string
  ): Promise<
    | { status: "success"; execution: Execution }
    | { status: "notFound" | "pending" | "systemError" }
  > {
    const order = await this.fetchPrivateList("/v1/orders", { clientOrderId });
    if (order.status !== "success") return { status: order.status };
    const [detail] = order.list;
    if (!detail) return { status: "notFound" };
    if (!["EXECUTED", "CANCELED", "EXPIRED"].includes(detail.status))
      return { status: "pending" };

    const side = detail.side;
    const executedSize = Number(detail.executedSize);
    if (executedSize === 0)
      return {
        status: "success",
        execution: { side, size: 0, amount: 0, fee: 0 },
      };

    const executions = await this.fetchPrivateList("/v1/executions", {
      clientOrderId,
    });
    if (executions.status !== "success") return { status: "pending" };
    const sum = (pick: (item: Record<string, string>) => number) =>
      executions.list.reduce((total, item) => total + pick(item), 0);
    const size = Number(sum((item) => Number(item.size)).toFixed(8));
    const amount = sum((item) => Number(item.size) * Number(item.price));
    const fee = sum((item) => Number(item.fee));
    if (size !== executedSize || !Number.isFinite(amount + fee))
      return { status: "pending" };
    return { status: "success", execution: { side, size, amount, fee } };
  }

  private async fetchPrivateList(
    path: string,
    params: Record<string, string>
  ): Promise<
    | { status: "success"; list: Record<string, string>[] }
    | { status: "notFound" | "systemError" }
  > {
    try {
      // 署名の対象に、URLのパラメーターは含めない
      const { data } = await axios.get(BASE_PRIVATE + path, {
        params,
        headers: this.generateHeaders("GET", path),
        timeout: 10_000,
      });
      if (data?.status === 0)
        return { status: "success", list: data.data?.list ?? [] };
      const isNotFound = data?.messages?.[0]?.message_code === "ERR-5123";
      return { status: isNotFound ? "notFound" : "systemError" };
    } catch {
      return { status: "systemError" };
    }
  }
}
