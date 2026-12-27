import axios from "axios";

export const findPriceAlert = async (): Promise<
  | {
      id: number;
      conditions: { isUpperLimit: boolean; symbol: string; price: number };
    }
  | null
> => {
  const response = await axios.get("/api/priceAlert");

  return response.data;
};

export const createPriceAlert = async (request: {
  isUpperLimit: boolean;
  symbol: string;
  price: number;
}): Promise<string> => {
  const { isUpperLimit, symbol, price } = request;
  const result = await axios.post("/api/priceAlert", {
    conditions: { isUpperLimit, symbol, price },
  });
  return result.data;
};

export const updatePriceAlert = async (request: {
  id: number;
  isUpperLimit: boolean;
  symbol: string;
  price: number;
}): Promise<string> => {
  const { id, isUpperLimit, symbol, price } = request;
  const result = await axios.put("/api/priceAlert", {
    id,
    conditions: { isUpperLimit, symbol, price },
  });
  return result.data;
};
