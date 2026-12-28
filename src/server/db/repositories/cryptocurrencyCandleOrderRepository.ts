import type { Prisma, PrismaClient } from "@prisma/client";

export class CryptocurrencyCandleOrderRepository {
  private prisma: PrismaClient | Prisma.TransactionClient;

  constructor(prismaClient: PrismaClient | Prisma.TransactionClient) {
    this.prisma = prismaClient;
  }

  async findByUserId(userId: number) {
    return await this.prisma.cryptocurrencyCandleOrder.findUnique({
      where: { userId },
    });
  }

  async create(data: Prisma.CryptocurrencyCandleOrderCreateInput) {
    return await this.prisma.cryptocurrencyCandleOrder.create({ data });
  }

  // 画面とバッチが同時に書き換えるため、条件に合う場合だけ更新し、更新できたかを返す
  async updateIf(
    where: Prisma.CryptocurrencyCandleOrderWhereInput,
    data: Prisma.CryptocurrencyCandleOrderUpdateManyMutationInput
  ) {
    const { count } = await this.prisma.cryptocurrencyCandleOrder.updateMany({
      where,
      data,
    });
    return count > 0;
  }
}
