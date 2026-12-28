import type { PrismaClient } from "@prisma/client";
import { createPost, refreshTokens } from "../../service/xApiService";
import XService from "../../service/xService";

jest.mock("../../service/xApiService");

const client = { clientId: "id", clientSecret: "secret" };
const account = {
  id: 1,
  userId: 1,
  ...client,
  accessToken: "access",
  refreshToken: "refresh",
  expiresAt: new Date(Date.now() + 3_600_000),
  isEnabled: 1,
};

describe("XService", () => {
  const xAccount = {
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };
  const db = { xAccount, $queryRaw: jest.fn(), $transaction: jest.fn() };
  const service = new XService(db as unknown as PrismaClient);

  beforeEach(() => {
    jest.resetAllMocks();
    jest.spyOn(console, "error").mockImplementation(() => {});
    db.$transaction.mockImplementation((callback) => callback(db));
    (createPost as jest.Mock).mockResolvedValue({ status: "success" });
  });

  it("トークンを含めずに設定を返す", async () => {
    xAccount.findFirst.mockResolvedValue(account);
    expect(await service.find()).toEqual({
      id: 1,
      ...client,
      isConnected: true,
      isEnabled: true,
    });
    xAccount.findFirst.mockResolvedValue(null);
    expect(await service.find()).toBeUndefined();
  });

  it("最初は無効の状態で作成する", async () => {
    expect(await service.create(client)).toEqual({ status: "success" });
    expect(xAccount.create).toHaveBeenCalledWith({
      data: { userId: 1, isEnabled: 0, ...client },
    });
  });

  it("クライアントを変えたら、連携を解除して無効にする", async () => {
    await service.updateClient(1, client);
    expect(xAccount.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: {
        ...client,
        accessToken: null,
        refreshToken: null,
        expiresAt: null,
        isEnabled: 0,
      },
    });
  });

  it("保存の失敗を返す", async () => {
    xAccount.update.mockRejectedValue(new Error());
    expect(await service.updateEnabled(1, true)).toEqual({
      status: "systemError",
    });
  });

  it("期限内のトークンはそのまま使う", async () => {
    xAccount.findFirst.mockResolvedValue(account);
    expect(await service.post("text")).toEqual({ status: "success" });
    expect(refreshTokens).not.toHaveBeenCalled();
    expect(createPost).toHaveBeenCalledWith("access", "text");
  });

  it("期限切れなら更新し、新しいトークンを保存してから投稿する", async () => {
    const tokens = {
      accessToken: "new",
      refreshToken: "new_refresh",
      expiresAt: new Date(),
    };
    xAccount.findFirst.mockResolvedValue({ ...account, expiresAt: new Date() });
    (refreshTokens as jest.Mock).mockResolvedValue({
      status: "success",
      tokens,
    });

    await service.post("text");

    expect(xAccount.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: tokens,
    });
    expect(createPost).toHaveBeenCalledWith("new", "text");
  });

  it("更新できない場合や未連携の場合は投稿しない", async () => {
    xAccount.findFirst.mockResolvedValue({ ...account, expiresAt: null });
    (refreshTokens as jest.Mock).mockResolvedValue({ status: "unauthorized" });
    expect(await service.post("text")).toEqual({ status: "unauthorized" });

    xAccount.findFirst.mockResolvedValue({ ...account, refreshToken: null });
    expect(await service.post("text")).toEqual({ status: "unauthorized" });
    expect(createPost).not.toHaveBeenCalled();
  });
});
