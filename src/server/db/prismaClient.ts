import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

const prisma = globalForPrisma.prisma ?? new PrismaClient();

// 開発時の再読み込みのたびにDB接続が増えるのを防ぐ
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export default prisma;
