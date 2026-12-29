import "server-only";
import GmoApiService from "../service/gmoApiService";
import GmoService from "../service/gmoService";
import { verifyAccess } from "./access";

export type WalletAsset = {
  symbol: string;
  amount: number;
  available: number;
  // 円に直した金額。GMOコインが返す評価レートで計算する
  value: number;
};

export type Wallet =
  | { status: "success"; total: number; assets: WalletAsset[] }
  | { status: "missingKey" | "systemError" };

export const getWallet = async (): Promise<Wallet> => {
  await verifyAccess();
  const gmo = await new GmoService().find();
  if (!gmo) return { status: "missingKey" };

  const { data } = await new GmoApiService(gmo).fetchAssets();
  if (!data) return { status: "systemError" };

  const assets = data
    .filter(({ amount }) => amount > 0)
    .map(({ symbol, amount, available, conversionRate }) => ({
      symbol,
      amount,
      available,
      value: amount * conversionRate,
    }))
    // 注文に使う日本円を先頭にし、ほかは金額の大きい順に並べる
    .sort(
      (a, b) =>
        Number(b.symbol === "JPY") - Number(a.symbol === "JPY") ||
        b.value - a.value
    );
  return {
    status: "success",
    total: assets.reduce((sum, { value }) => sum + value, 0),
    assets,
  };
};
