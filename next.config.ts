import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 親ディレクトリのlockfileをプロジェクトルートと誤認させない
  turbopack: { root: __dirname },
};

export default nextConfig;
