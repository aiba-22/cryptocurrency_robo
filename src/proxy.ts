import { NextResponse, type NextRequest } from "next/server";

const ALLOWED_HOSTNAMES = ["localhost", "127.0.0.1"];

// ログイン機能がないため、ブラウザで開いた他のサイトからAPIを操作されるのを防ぐ
export const proxy = (request: NextRequest) => {
  const host = request.headers.get("host") ?? "";
  // 外部ドメインを127.0.0.1に向ける攻撃（DNSリバインディング）を防ぐ
  if (!ALLOWED_HOSTNAMES.includes(host.replace(/:\d+$/, ""))) return forbidden();

  const isReadOnly = request.method === "GET" || request.method === "HEAD";
  const isSameOrigin = request.headers.get("origin") === `http://${host}`;
  if (!isReadOnly && !isSameOrigin) return forbidden();

  return NextResponse.next();
};

const forbidden = () =>
  NextResponse.json({ status: "forbidden" }, { status: 403 });

export const config = { matcher: "/api/:path*" };
