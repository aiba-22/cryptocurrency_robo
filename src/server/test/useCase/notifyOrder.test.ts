import { notifyOrder } from "../../useCase/notifyOrder";
import { postQuailDiary } from "../../useCase/postQuailDiary";
import { sendLineNotification } from "../../useCase/sendLineNotification";

jest.mock("../../useCase/postQuailDiary");
jest.mock("../../useCase/sendLineNotification");

const sell = {
  status: "success",
  symbol: "BTC",
  side: "SELL",
  price: 100,
  size: 1,
  isSettingUpdateFailed: false,
};

describe("notifyOrder", () => {
  beforeEach(() => jest.resetAllMocks());

  it("成功した売り注文は、LINEに送った後、通貨だけを渡して日記に書く", async () => {
    await notifyOrder(sell);

    expect(sendLineNotification).toHaveBeenCalledTimes(1);
    expect((postQuailDiary as jest.Mock).mock.calls).toEqual([["BTC"]]);
  });

  it.each([{ side: "BUY" }, { status: "failure" }, { status: "systemError" }])(
    "%pの場合はLINEにだけ送る",
    async (change) => {
      await notifyOrder({ ...sell, ...change });

      expect(sendLineNotification).toHaveBeenCalledTimes(1);
      expect(postQuailDiary).not.toHaveBeenCalled();
    }
  );
});
