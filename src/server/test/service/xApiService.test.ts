import axios, { AxiosError } from "axios";
import {
  buildAuthorizeUrl,
  createPost,
  exchangeCode,
  refreshTokens,
} from "../../service/xApiService";

const client = { clientId: "id", clientSecret: "secret" };
const callback = "http://127.0.0.1:3000/setting/x/callback";

const httpError = (code?: number) => {
  const error = new AxiosError("failed");
  if (code) error.response = { status: code } as AxiosError["response"];
  return error;
};

describe("xApiService", () => {
  let errorLog: jest.SpyInstance;
  let post: jest.SpyInstance;
  beforeEach(() => {
    errorLog = jest.spyOn(console, "error").mockImplementation(() => {});
    post = jest.spyOn(axios, "post");
    jest.useFakeTimers({ now: 0 });
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("連携を許可する画面のURLを作る", () => {
    const url = buildAuthorizeUrl({
      clientId: "id",
      state: "st",
      codeChallenge: "ch",
    });
    expect(url).not.toContain("+");
    const { origin, pathname, searchParams } = new URL(url);
    expect(origin + pathname).toBe("https://x.com/i/oauth2/authorize");
    expect(Object.fromEntries(searchParams)).toEqual({
      response_type: "code",
      client_id: "id",
      redirect_uri: callback,
      scope: "tweet.read tweet.write users.read offline.access",
      state: "st",
      code_challenge: "ch",
      code_challenge_method: "S256",
    });
  });

  it("認可コードをトークンに交換する", async () => {
    post.mockResolvedValue({
      data: { access_token: "a", refresh_token: "r", expires_in: 7200 },
    });

    expect(
      await exchangeCode(client, { code: "c", codeVerifier: "v" })
    ).toEqual({
      status: "success",
      tokens: {
        accessToken: "a",
        refreshToken: "r",
        expiresAt: new Date(7_200_000),
      },
    });

    const [url, body, config] = post.mock.calls[0];
    expect(url).toBe("https://api.x.com/2/oauth2/token");
    expect(Object.fromEntries(body)).toEqual({
      grant_type: "authorization_code",
      code: "c",
      redirect_uri: callback,
      code_verifier: "v",
    });
    expect(config.auth).toEqual({ username: "id", password: "secret" });
  });

  it("新しいリフレッシュトークンが返らなければ、今のものを使い続ける", async () => {
    post.mockResolvedValue({ data: { access_token: "a", expires_in: 60 } });
    const { tokens } = await refreshTokens(client, "old");
    expect(tokens?.refreshToken).toBe("old");
  });

  it.each([
    [400, "unauthorized"],
    [401, "unauthorized"],
    [503, "systemError"],
  ])("トークンの取得がHTTP %sなら%sを返す", async (code, status) => {
    post.mockRejectedValue(httpError(code));
    expect(await refreshTokens(client, "old")).toEqual({ status });
  });

  it("本文を投稿する", async () => {
    post.mockResolvedValue({ status: 201 });
    expect(await createPost("token", "こんにちは")).toEqual({
      status: "success",
    });
    expect(post).toHaveBeenCalledWith(
      "https://api.x.com/2/tweets",
      { text: "こんにちは" },
      { headers: { Authorization: "Bearer token" }, timeout: 10_000 }
    );
  });

  it.each([
    [401, "unauthorized"],
    [402, "noCredit"],
    [403, "forbidden"],
    [429, "tooManyRequests"],
    [500, "systemError"],
    [undefined, "systemError"],
  ])(
    "HTTP %sを%sとして返し、秘密の値をログに出さない",
    async (code, status) => {
      post.mockRejectedValue(httpError(code));
      expect(await createPost("token", "text")).toEqual({ status });
      expect(errorLog.mock.calls).toEqual([
        ["X post failed:", code ?? "no response"],
      ]);
    }
  );
});
