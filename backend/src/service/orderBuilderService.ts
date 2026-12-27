import { ORDER_SIDE } from "./constants";

type Rate = {
  ask: string;
  bid: string;
  symbol: string;
};

type Asset = {
  amount: number;
  available: number;
  conversionRate: number;
  symbol: string;
};

type TradingRule = {
  symbol: string;
  minOrderSize: string;
  sizeStep: string;
};

type OrderConditions = {
  id: number;
  symbol: string;
  basePrice: number;
  isEnabled: number;
  buyPriceAdjustmentRate: number;
  buyVolumeAdjustmentRate: number;
  sellPriceAdjustmentRate: number;
  sellVolumeAdjustmentRate: number;
};

type StaticConditions = {
  id: number;
  symbol: string;
  targetPrice: number;
  volume: number;
  type: number;
  isEnabled: number;
};

type Order = {
  symbol: string;
  side: string;
  price: number;
  size: number;
};

export class OrderBuilderService {
  buildAdjustmentSellOrder({
    orderConditions,
    rateList,
    assets,
    ruleList,
  }: {
    orderConditions: OrderConditions;
    rateList: Rate[];
    assets: Asset[];
    ruleList: TradingRule[];
  }): Order | undefined {
    if (!this.isConditionEnabled(orderConditions)) return;

    const rateMap = this.mapRateBySymbol(rateList);
    const assetMap = this.mapAvailableBySymbol(assets);

    const rate = rateMap.get(orderConditions.symbol);
    if (!rate) return;
    const available = assetMap.get(orderConditions.symbol);
    if (!available) return;

    const targetSellPrice =
      orderConditions.basePrice * (1 + orderConditions.sellPriceAdjustmentRate);
    if (rate.bid <= targetSellPrice) return;

    const size = this.adjustSizeToRule({
      symbol: orderConditions.symbol,
      size: orderConditions.sellVolumeAdjustmentRate * available,
      ruleList,
    });
    if (!size) return;

    return this.createOrder(
      orderConditions.symbol,
      ORDER_SIDE.SELL,
      rate.bid,
      size
    );
  }

  buildAdjustmentBuyOrder({
    orderConditions,
    rateList,
    assets,
    ruleList,
  }: {
    orderConditions: OrderConditions;
    rateList: Rate[];
    assets: Asset[];
    ruleList: TradingRule[];
  }): Order | undefined {
    if (!this.isConditionEnabled(orderConditions)) return;

    const rateMap = this.mapRateBySymbol(rateList);
    const assetMap = this.mapAvailableBySymbol(assets);

    const rate = rateMap.get(orderConditions.symbol);
    if (!rate) return;

    const availableJPY = assetMap.get("JPY");
    if (!availableJPY) return;

    const targetPrice =
      orderConditions.basePrice * (1 - orderConditions.buyPriceAdjustmentRate);

    if (rate.ask >= targetPrice) return;

    const buyAmount = orderConditions.buyVolumeAdjustmentRate * availableJPY;

    const size = this.adjustSizeToRule({
      symbol: orderConditions.symbol,
      size: buyAmount / rate.ask,
      ruleList,
    });
    if (!size) return;

    return this.createOrder(
      orderConditions.symbol,
      ORDER_SIDE.BUY,
      rate.ask,
      size
    );
  }

  buildStaticBuyOrder({
    conditions,
    rateList,
    assets,
  }: {
    conditions?: StaticConditions;
    rateList: Rate[];
    assets: Asset[];
  }): Order | undefined {
    if (this.isConditionEnabled(conditions) === false) return;

    const rateMap = this.mapRateBySymbol(rateList);
    const assetMap = this.mapAvailableBySymbol(assets);

    const rate = rateMap.get(conditions.symbol);
    const availableJPY = assetMap.get("JPY") ?? 0;

    if (!rate || rate.ask >= conditions.targetPrice) return;

    const totalAmount = conditions.volume * conditions.targetPrice;
    if (totalAmount > availableJPY) return;

    return this.createOrder(
      conditions.symbol,
      ORDER_SIDE.BUY,
      rate.ask,
      conditions.volume
    );
  }

  buildStaticSellOrder({
    conditions,
    rateList,
    assets,
  }: {
    conditions?: StaticConditions;
    rateList: Rate[];
    assets: Asset[];
  }): Order | undefined {
    if (!this.isConditionEnabled(conditions)) return;

    const rateMap = this.mapRateBySymbol(rateList);
    const assetMap = this.mapAvailableBySymbol(assets);

    const rate = rateMap.get(conditions.symbol);
    const available = assetMap.get(conditions.symbol) ?? 0;

    if (
      !rate ||
      rate.bid <= conditions.targetPrice ||
      conditions.volume > available
    )
      return;

    return this.createOrder(
      conditions.symbol,
      ORDER_SIDE.SELL,
      rate.bid,
      conditions.volume
    );
  }

  private isConditionEnabled(conditions?: {
    isEnabled: number;
  }): conditions is { isEnabled: number } {
    if (!conditions || conditions.isEnabled === 0) return false;
    return true;
  }

  // 取引所の注文単位に合わせて切り捨てる。最小注文数量に満たない場合は注文しない
  private adjustSizeToRule({
    symbol,
    size,
    ruleList,
  }: {
    symbol: string;
    size: number;
    ruleList: TradingRule[];
  }): number | undefined {
    const rule = ruleList.find((rule) => rule.symbol === symbol);
    if (!rule) return;

    const step = Number(rule.sizeStep);
    const decimals = rule.sizeStep.split(".")[1]?.length ?? 0;
    // 0.3 / 0.1 = 2.999... のような浮動小数点誤差で1単位少なくなるのを防ぐ
    const stepCount = Math.floor(size / step + 1e-9);
    const adjustedSize = Number((stepCount * step).toFixed(decimals));

    if (adjustedSize < Number(rule.minOrderSize)) return;
    return adjustedSize;
  }

  private createOrder(
    symbol: string,
    side: string,
    price: number,
    size: number
  ): Order {
    return {
      symbol,
      side,
      price: parseFloat(price.toFixed(3)),
      size,
    };
  }

  private mapRateBySymbol(
    rateList: Rate[]
  ): Map<string, { ask: number; bid: number }> {
    return new Map(
      rateList.map((rate) => [
        rate.symbol,
        {
          ask: parseFloat(rate.ask),
          bid: parseFloat(rate.bid),
        },
      ])
    );
  }

  private mapAvailableBySymbol(assets: Asset[]): Map<string, number> {
    return new Map(assets.map((asset) => [asset.symbol, asset.available]));
  }
}
