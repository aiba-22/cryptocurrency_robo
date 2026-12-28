import XService from "../service/xService";

const formatNow = () =>
  new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date());

// 公開されるため、価格と数量は載せない。
// Xは同じ文章の投稿を拒否するので、日時を入れて毎回違う文にする
export const buildQuailDiary = (symbol: string) =>
  `【出稼ぎウズラ日記】\n${symbol}を売って稼いできたっぴ！\n（${formatNow()}）`;

// 日記の失敗で売買の処理を止めないよう、例外は外に出さない
export const postQuailDiary = async (symbol: string) => {
  try {
    const service = new XService();
    const account = await service.find();
    if (!account?.isEnabled) return;
    await service.post(buildQuailDiary(symbol));
  } catch (error) {
    console.error("Quail diary error:", (error as Error)?.name);
  }
};
