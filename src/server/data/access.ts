import "server-only";
import { headers } from "next/headers";
import { isLocalHost } from "../localHost";

// ログイン機能をつけるときは、ここを認証の確認に置き換える
export const verifyAccess = async () => {
  const host = (await headers()).get("host");
  if (!isLocalHost(host)) throw new Error("Forbidden");
};
