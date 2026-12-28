import { saveGmoSchema } from "../../schema/gmoSchema";
import { ZodError } from "zod";

describe("gmoSchema", () => {
  describe("saveGmoSchema", () => {
    describe("apiKey", () => {
      const invalidValues = [undefined, null, ""];
      it.each(invalidValues)(
        "不正な値の場合、バリデーションエラーが発生する",
        (value) => {
          const invalidData = {
            apiKey: value,
            secretKey: "validSecretKey",
          };

          expect(() => saveGmoSchema.parse(invalidData)).toThrow(ZodError);
        }
      );
    });

    describe("secretKey", () => {
      const invalidValues = [undefined, null, ""];
      it.each(invalidValues)(
        "不正な値の場合、バリデーションエラーが発生する",
        (value) => {
          const invalidData = {
            apiKey: "validApiKey",
            secretKey: value,
          };

          expect(() => saveGmoSchema.parse(invalidData)).toThrow(ZodError);
        }
      );
    });

    it("有効な値の時、バリデーションが通る", () => {
      const validData = {
        apiKey: "validApiKey",
        secretKey: "validSecretKey",
      };

      expect(() => saveGmoSchema.parse(validData)).not.toThrow();
    });
  });
});
