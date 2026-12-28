import type { Prisma, PrismaClient } from "@prisma/client";

export class XAccountRepository {
  private prisma: PrismaClient | Prisma.TransactionClient;

  constructor(prismaClient: PrismaClient | Prisma.TransactionClient) {
    this.prisma = prismaClient;
  }

  async findByUserId(userId: number) {
    return await this.prisma.xAccount.findFirst({ where: { userId } });
  }

  async create(data: Prisma.XAccountCreateInput) {
    return await this.prisma.xAccount.create({ data });
  }

  async update({ id, data }: { id: number; data: Prisma.XAccountUpdateInput }) {
    return await this.prisma.xAccount.update({ where: { id }, data });
  }
}
