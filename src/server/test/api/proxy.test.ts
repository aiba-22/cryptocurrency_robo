import { NextRequest } from "next/server";
import { proxy } from "../../../proxy";

const send = (method: string, headers: Record<string, string>) =>
  proxy(new NextRequest("http://localhost:3000/setting", { method, headers }))
    .status;

const host = "localhost:3000";

describe("proxy", () => {
  it.each([
    ["GET", { host }],
    ["POST", { host, origin: "http://localhost:3000" }],
    ["PUT", { host: "127.0.0.1:3000", origin: "http://127.0.0.1:3000" }],
  ])("自分の画面からの%sを許可する", (method, headers) => {
    expect(send(method, headers as Record<string, string>)).toBe(200);
  });

  it.each([
    [
      "他サイトからの書き込み",
      "POST",
      { host, origin: "https://evil.example" },
    ],
    [
      "別ポートからの書き込み",
      "PUT",
      { host, origin: "http://localhost:8080" },
    ],
    ["Originのない書き込み", "POST", { host }],
    ["外部ドメイン名での読み取り", "GET", { host: "evil.example:3000" }],
  ])("%sを拒否する", (_name, method, headers) => {
    expect(send(method, headers as Record<string, string>)).toBe(403);
  });
});
