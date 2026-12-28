import XService from "../service/xService";

const formatNow = () =>
  new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date());

// 公開されるため、価格と数量は載せない。稼いだ額は、正確にわかる場合だけ載せる。
// Xは同じ文章の投稿を拒否するので、日時を入れて毎回違う文にする
export const buildQuailDiary = (symbol: string, profit = 0) => {
  // 豆は1粒1円として数える
  const yen = Math.floor(profit).toLocaleString("ja-JP");
  const result =
    profit >= 1 ? `豆${yen}粒分（${yen}円）稼いだっぴ！` : "稼いできたっぴ！";
  return `【出稼ぎウズラ日記】\n${symbol}を売って${result}\n（${formatNow()}）`;
};

// 日記の失敗で売買の処理を止めないよう、例外は外に出さない
export const postQuailDiary = async (symbol: string, profit?: number) => {
  try {
    const service = new XService();
    const account = await service.find();
    if (!account?.isEnabled) return;
    await service.post(buildQuailDiary(symbol, profit));
  } catch (error) {
    console.error("Quail diary error:", (error as Error)?.name);
  }
};
