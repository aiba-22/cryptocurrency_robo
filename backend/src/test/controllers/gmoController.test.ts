import * as controller from "../../controllers/gmoAccountController";
import * as schema from "../../schema/gmoSchema";
import GmoService from "../../service/gmoService";

const mockResponse = () => {
  const res = {} as any;
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

const mockRequest = (body: any) => ({ body });

describe("gmoControllerのテスト", () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  describe("list関数のテスト", () => {
    it("正常時はjsonで結果を返す", async () => {
      const req = mockRequest({});
      const res = mockResponse();

      const mockResult = {
        id: 1,
        apiKey: "gmo_api_key",
        secretKey: "gmo_secret_key",
      };
      jest.spyOn(GmoService.prototype, "find").mockResolvedValue(mockResult);

      await controller.get(req as any, res);

      expect(res.json).toHaveBeenCalledWith(mockResult);
    });

    it("例外発生時は例外がthrowされる", async () => {
      const req = mockRequest({});
      const res = mockResponse();

      jest.spyOn(GmoService.prototype, "find").mockImplementation(() => {
        throw new Error();
      });

      await expect(controller.get(req as any, res)).rejects.toThrow();
    });
  });

  describe("create関数のテスト", () => {
    const validBody = {
      id: 1,
      apiKey: "gmo_api_key",
      secretKey: "gmo_secret_key",
    };

    it("正常時は200でsuccessを返す", async () => {
      const req = mockRequest(validBody);
      const res = mockResponse();

      jest.spyOn(schema.createGmoSchema, "parse").mockReturnValue(validBody);
      jest.spyOn(GmoService.prototype, "create").mockResolvedValue({ status: "success" });

      await controller.create(req as any, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({ status: "success" });
    });

    it("例外発生時は例外がthrowされる", async () => {
      const req = mockRequest(validBody);
      const res = mockResponse();

      jest.spyOn(schema.createGmoSchema, "parse").mockImplementation(() => {
        throw new Error();
      });

      await expect(controller.create(req as any, res)).rejects.toThrow();
    });
  });

  describe("update関数のテスト", () => {
    const validBody = {
      id: 1,
      apiKey: "gmo_api_key",
      secretKey: "gmo_secret_key",
    };

    it("正常時は200でsuccessを返す", async () => {
      const req = mockRequest(validBody);
      const res = mockResponse();

      jest.spyOn(schema.updateGmoSchema, "parse").mockReturnValue(validBody);
      jest.spyOn(GmoService.prototype, "update").mockResolvedValue({ status: "success" });

      await controller.update(req as any, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({ status: "success" });
    });

    it("例外発生時は例外がthrowされる", async () => {
      const req = mockRequest(validBody);
      const res = mockResponse();

      jest.spyOn(schema.updateGmoSchema, "parse").mockImplementation(() => {
        throw new Error();
      });

      await expect(controller.update(req as any, res)).rejects.toThrow();
    });
  });
});
