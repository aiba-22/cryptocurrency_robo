import type { PrismaClient } from "@prisma/client";
import prisma from "../db/prismaClient";
import { XAccountRepository } from "../db/repositories/xAccountRepository";
import { USER_ID } from "./constants";
import {
  createPost,
  refreshTokens,
  type XClient,
  type XTokens,
} from "./xApiService";

// 投稿の途中で期限が切れないよう、少し早めに更新する
const EXPIRY_MARGIN = 60_000;

export default class XService {
  private repository: XAccountRepository;

  constructor(private prismaClient: PrismaClient = prisma) {
    this.repository = new XAccountRepository(prismaClient);
  }

  async find() {
    const account = await this.repository.findByUserId(USER_ID);
    if (!account) return;
    return {
      id: account.id,
      clientId: account.clientId,
      clientSecret: account.clientSecret,
      isConnected: !!account.refreshToken,
      isEnabled: account.isEnabled === 1,
    };
  }

  // 公開される投稿なので、画面で有効にするまでは投稿しない
  async create(client: XClient) {
    return this.run(() =>
      this.repository.create({ userId: USER_ID, isEnabled: 0, ...client })
    );
  }

  // トークンは発行元のクライアントでしか使えないため、連携からやり直す
  async updateClient(id: number, client: XClient) {
    return this.run(() =>
      this.repository.update({
        id,
        data: {
          ...client,
          accessToken: null,
          refreshToken: null,
          expiresAt: null,
          isEnabled: 0,
        },
      })
    );
  }

  async updateTokens(id: number, tokens: XTokens) {
    return this.run(() => this.repository.update({ id, data: tokens }));
  }

  async updateEnabled(id: number, isEnabled: boolean) {
    return this.run(() =>
      this.repository.update({ id, data: { isEnabled: isEnabled ? 1 : 0 } })
    );
  }

  async post(text: string) {
    const { status, accessToken } = await this.getAccessToken();
    if (!accessToken) return { status };
    return createPost(accessToken, text);
  }

  // リフレッシュトークンは更新のたびに変わることがある。
  // 画面とバッチが同時に更新して連携が切れるのを防ぐため、行をロックする
  private async getAccessToken(): Promise<{
    status: string;
    accessToken?: string;
  }> {
    return this.prismaClient.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT id FROM XAccount WHERE userId = ${USER_ID} FOR UPDATE`;
        const repository = new XAccountRepository(tx);
        const account = await repository.findByUserId(USER_ID);
        if (!account?.refreshToken) return { status: "unauthorized" };

        const { accessToken, expiresAt } = account;
        if (
          accessToken &&
          expiresAt &&
          expiresAt.getTime() - EXPIRY_MARGIN > Date.now()
        )
          return { status: "success", accessToken };

        const { status, tokens } = await refreshTokens(
          account,
          account.refreshToken
        );
        if (!tokens) return { status };
        await repository.update({ id: account.id, data: tokens });
        return { status, accessToken: tokens.accessToken };
      },
      { maxWait: 15_000, timeout: 20_000 }
    );
  }

  private async run(save: () => Promise<unknown>) {
    try {
      await save();
      return { status: "success" };
    } catch (error) {
      // Prismaのエラー本文には保存しようとした値が含まれることがある
      console.error("X account save error:", (error as Error)?.name);
      return { status: "systemError" };
    }
  }
}
