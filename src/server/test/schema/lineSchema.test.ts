import { saveLineSchema } from "../../schema/lineSchema";
import { ZodError } from "zod";

describe("lineSchema", () => {
  describe("saveLineSchema", () => {
    describe("channelAccessToken", () => {
      const invalidValues = [undefined, null, ""];
      it.each(invalidValues)(
        "不正な値の場合、バリデーションエラーが発生する",
        (value) => {
          const invalidData = {
            channelAccessToken: value,
            lineUserId: "validLineUserId",
          };

          expect(() => saveLineSchema.parse(invalidData)).toThrow(ZodError);
        }
      );
    });

    describe("lineUserId", () => {
      const invalidValues = [undefined, null, ""];
      it.each(invalidValues)(
        "不正な値の場合、バリデーションエラーが発生する",
        (value) => {
          const invalidData = {
            channelAccessToken: "validChannelAccessToken",
            lineUserId: value,
          };

          expect(() => saveLineSchema.parse(invalidData)).toThrow(ZodError);
        }
      );
    });

    it("有効な値の時、バリデーションが通る", () => {
      const validData = {
        channelAccessToken: "validChannelAccessToken",
        lineUserId: "validLineUserId",
      };

      expect(() => saveLineSchema.parse(validData)).not.toThrow();
    });
  });
});
