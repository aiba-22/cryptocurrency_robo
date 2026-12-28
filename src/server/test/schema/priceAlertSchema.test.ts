import { savePriceAlertSchema } from "../../schema/priceAlertSchema";
import { ZodError } from "zod";

describe("priceAlertSchema", () => {
  describe("savePriceAlertSchema", () => {
    describe("isUpperLimit", () => {
      const invalidValues = [undefined, null, "true", "false", 1, 0];
      it.each(invalidValues)(
        "不正な値の場合、バリデーションエラーが発生する",
        (value) => {
          const invalidData = {
            isUpperLimit: value,
            symbol: "BTC",
            price: 100,
          };

          expect(() => savePriceAlertSchema.parse(invalidData)).toThrow(
            ZodError
          );
        }
      );
    });

    describe("symbol", () => {
      const invalidValues = [undefined, null, "", 123, true];
      it.each(invalidValues)(
        "不正な値の場合、バリデーションエラーが発生する",
        (value) => {
          const invalidData = {
            isUpperLimit: true,
            symbol: value,
            price: 100,
          };

          expect(() => savePriceAlertSchema.parse(invalidData)).toThrow(
            ZodError
          );
        }
      );
    });

    describe("price", () => {
      const invalidValues = [undefined, null, "", "100", -100, 0];
      it.each(invalidValues)(
        "不正な値の場合、バリデーションエラーが発生する",
        (value) => {
          const invalidData = {
            isUpperLimit: true,
            symbol: "BTC",
            price: value,
          };

          expect(() => savePriceAlertSchema.parse(invalidData)).toThrow(
            ZodError
          );
        }
      );
    });

    it("有効な値の時、バリデーションが通る", () => {
      const validData = {
        isUpperLimit: true,
        symbol: "BTC",
        price: 100,
      };

      expect(() => savePriceAlertSchema.parse(validData)).not.toThrow();
    });
  });
});
