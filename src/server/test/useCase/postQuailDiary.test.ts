import XService from "../../service/xService";
import { postQuailDiary } from "../../useCase/postQuailDiary";

jest.mock("../../service/xService");

describe("postQuailDiary", () => {
  const find = jest.fn();
  const post = jest.fn();

  beforeEach(() => {
    jest.resetAllMocks();
    jest.spyOn(console, "error").mockImplementation(() => {});
    (XService as jest.Mock).mockImplementation(() => ({ find, post }));
    jest.useFakeTimers({ now: new Date("2026-12-28T13:05:00Z") });
  });
  afterEach(() => jest.useRealTimers());

  it("有効なときは、通貨と日本時間を投稿する", async () => {
    find.mockResolvedValue({ isEnabled: true });
    await postQuailDiary("BTC");
    expect(post.mock.calls).toEqual([
      ["【出稼ぎウズラ日記】\nBTCを売って稼いできたっぴ！\n（12/28 22:05）"],
    ]);
  });

  it.each([undefined, { isEnabled: false }])(
    "設定が%pなら投稿しない",
    async (account) => {
      find.mockResolvedValue(account);
      await postQuailDiary("BTC");
      expect(post).not.toHaveBeenCalled();
    }
  );

  it("DBや投稿で例外が起きても外に出さない", async () => {
    find.mockRejectedValueOnce(new Error());
    await expect(postQuailDiary("BTC")).resolves.toBeUndefined();

    find.mockResolvedValue({ isEnabled: true });
    post.mockRejectedValue(new Error());
    await expect(postQuailDiary("BTC")).resolves.toBeUndefined();
  });
});
