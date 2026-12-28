import type { PrismaClient } from "@prisma/client";
import type { CandleInterval } from "../../feature/automaticTrading/constants";
import prisma from "../db/prismaClient";
import { CryptocurrencyCandleOrderRepository } from "../db/repositories/cryptocurrencyCandleOrderRepository";
import type { Position } from "./candleOrderBuilder";
import { USER_ID } from "./constants";

type Setting = {
  symbol: string;
  candleInterval: CandleInterval;
  budget: number;
  isEnabled: number;
};

const NO_POSITION = { positionSize: 0, positionCost: 0 };

export default class CryptocurrencyCandleOrderService {
  private repository: CryptocurrencyCandleOrderRepository;

  constructor(prismaClient: PrismaClient = prisma) {
    this.repository = new CryptocurrencyCandleOrderRepository(prismaClient);
  }

  async find() {
    const order = await this.repository.findByUserId(USER_ID);
    if (!order) return;
    return {
      id: order.id,
      symbol: order.symbol,
      candleInterval: order.candleInterval as CandleInterval,
      budget: order.budget,
      isEnabled: order.isEnabled,
      position: {
        size: Number(order.positionSize),
        cost: Number(order.positionCost),
      },
      pendingOrderId: order.pendingOrderId,
      pendingAt: order.pendingAt,
    };
  }

  async create(setting: Setting) {
    return this.run(async () => {
      await this.repository.create({ userId: USER_ID, ...setting });
      return "success";
    });
  }

  // 買った通貨の記録が別の通貨のものにならないよう、売り切るまで通貨は変えられない
  async update(id: number, setting: Setting) {
    return this.run(async () => {
      const isUpdated = await this.repository.updateIf(
        {
          id,
          OR: [
            { symbol: setting.symbol },
            { positionSize: 0, pendingOrderId: null },
          ],
        },
        setting
      );
      return isUpdated ? "success" : "positionHeld";
    });
  }

  async clearPosition(id: number) {
    return this.run(async () => {
      const isUpdated = await this.repository.updateIf(
        { id, pendingOrderId: null },
        { ...NO_POSITION, isEnabled: 0 }
      );
      return isUpdated ? "success" : "orderPending";
    });
  }

  async stop(id: number) {
    return this.run(async () => {
      await this.repository.updateIf({ id }, { isEnabled: 0 });
      return "success";
    });
  }

  // 注文を送る前に記録する。途中で止まっても、次回このIDで結果を確認できる。
  // 直前に画面で設定が変わっていたら、古い条件のまま注文しない
  async startOrder(
    order: Setting & { id: number },
    pendingOrderId: string
  ): Promise<boolean> {
    const { id, symbol, candleInterval, budget } = order;
    return this.repository.updateIf(
      {
        id,
        symbol,
        candleInterval,
        budget,
        isEnabled: 1,
        pendingOrderId: null,
      },
      { pendingOrderId, pendingAt: new Date() }
    );
  }

  // 数量の更新と注文の完了は同時に記録し、同じ約定を二重に数えないようにする
  async finishOrder(
    id: number,
    pendingOrderId: string,
    position?: Position
  ): Promise<boolean> {
    return this.repository.updateIf(
      { id, pendingOrderId },
      {
        pendingOrderId: null,
        pendingAt: null,
        ...(position && {
          positionSize: position.size.toFixed(8),
          positionCost: position.cost.toFixed(8),
        }),
      }
    );
  }

  private async run(save: () => Promise<string>) {
    try {
      return { status: await save() };
    } catch (error) {
      console.error("Candle order save error:", error);
      return { status: "systemError" };
    }
  }
}
