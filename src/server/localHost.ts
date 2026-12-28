const ALLOWED_HOSTNAMES = ["localhost", "127.0.0.1"];

// 外部ドメインを127.0.0.1に向ける攻撃（DNSリバインディング）を防ぐために使う
export const isLocalHost = (host: string | null) =>
  ALLOWED_HOSTNAMES.includes((host ?? "").replace(/:\d+$/, ""));
