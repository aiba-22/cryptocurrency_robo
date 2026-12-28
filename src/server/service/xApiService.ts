import axios from "axios";

export type XClient = { clientId: string; clientSecret: string };

export type XTokens = {
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
};

type TokenResult = { status: string; tokens?: XTokens };

const AUTHORIZE_URL = "https://x.com/i/oauth2/authorize";
const TOKEN_URL = "https://api.x.com/2/oauth2/token";
const POST_URL = "https://api.x.com/2/tweets";
// offline.accessがないと、連携が2時間で切れる
const SCOPE = "tweet.read tweet.write users.read offline.access";
const TIMEOUT = 10_000;

// Xの開発者画面に登録するURLと完全に一致させる。Xはlocalhostを受け付けない
export const X_APP_ORIGIN = "http://127.0.0.1:3000";
export const X_CALLBACK_URL = `${X_APP_ORIGIN}/setting/x/callback`;

const STATUS_BY_CODE: Record<number, string> = {
  401: "unauthorized",
  402: "noCredit",
  403: "forbidden",
  429: "tooManyRequests",
};

// errorには秘密の値が含まれるため、HTTPステータスだけを出力する
const handleError = (label: string, error: unknown) => {
  const code = axios.isAxiosError(error) ? error.response?.status : undefined;
  console.error(`${label} failed:`, code ?? "no response");
  return code;
};

export const buildAuthorizeUrl = ({
  clientId,
  state,
  codeChallenge,
}: {
  clientId: string;
  state: string;
  codeChallenge: string;
}) => {
  const url = new URL(AUTHORIZE_URL);
  url.search = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: X_CALLBACK_URL,
    scope: SCOPE,
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
  })
    .toString()
    .replace(/\+/g, "%20");
  return url.toString();
};

const requestTokens = async (
  { clientId, clientSecret }: XClient,
  params: Record<string, string>
): Promise<TokenResult> => {
  try {
    const { data } = await axios.post(TOKEN_URL, new URLSearchParams(params), {
      auth: { username: clientId, password: clientSecret },
      timeout: TIMEOUT,
    });
    const refreshToken = data?.refresh_token ?? params.refresh_token;
    if (!data?.access_token || !refreshToken) return { status: "systemError" };
    return {
      status: "success",
      tokens: {
        accessToken: data.access_token,
        refreshToken,
        expiresAt: new Date(Date.now() + (data.expires_in ?? 7200) * 1000),
      },
    };
  } catch (error) {
    const code = handleError("X token request", error);
    return {
      status: code === 400 || code === 401 ? "unauthorized" : "systemError",
    };
  }
};

export const exchangeCode = (
  client: XClient,
  { code, codeVerifier }: { code: string; codeVerifier: string }
) =>
  requestTokens(client, {
    grant_type: "authorization_code",
    code,
    redirect_uri: X_CALLBACK_URL,
    code_verifier: codeVerifier,
  });

export const refreshTokens = (client: XClient, refreshToken: string) =>
  requestTokens(client, {
    grant_type: "refresh_token",
    refresh_token: refreshToken,
  });

export const createPost = async (accessToken: string, text: string) => {
  try {
    await axios.post(
      POST_URL,
      { text },
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        timeout: TIMEOUT,
      }
    );
    return { status: "success" };
  } catch (error) {
    const code = handleError("X post", error);
    return { status: (code && STATUS_BY_CODE[code]) || "systemError" };
  }
};
