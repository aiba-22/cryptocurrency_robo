// 連携を始めたブラウザだけが完了できるように、確認用の値を一時的に持たせる
export const X_AUTH_COOKIE = "x_auth";

export const xAuthCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  path: "/setting/x",
  maxAge: 600,
} as const;
