import { NextResponse, type NextRequest } from "next/server";
import { isLocalHost } from "./server/localHost";

// ログイン機能がないため、ブラウザで開いた他のサイトから操作されるのを防ぐ
export const proxy = (request: NextRequest) => {
  const host = request.headers.get("host");
  if (!isLocalHost(host)) return forbidden();

  const isReadOnly = request.method === "GET" || request.method === "HEAD";
  const isSameOrigin = request.headers.get("origin") === `http://${host}`;
  if (!isReadOnly && !isSameOrigin) return forbidden();

  return NextResponse.next();
};

const forbidden = () =>
  NextResponse.json({ status: "forbidden" }, { status: 403 });

// 画面にも設定内容が含まれるため、静的ファイル以外のすべてを対象にする
export const config = { matcher: "/((?!_next/static|_next/image).*)" };
