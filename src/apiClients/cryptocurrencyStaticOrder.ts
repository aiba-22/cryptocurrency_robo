import axios from "axios";

export const listCryptocurrencyStaticOrder = async (): Promise<
  {
    id: number;
    symbol: string;
    targetPrice: number;
    volume: number;
    type: number;
    isEnabled: number;
  }[]
> => {
  const response = await axios.get(
    `/api/cryptocurrencyStaticOrder`
  );
  return response.data;
};

export const createCryptocurrencyStaticOrder = async (request: {
  symbol: string;
  targetPrice: number;
  volume: number;
  type: number;
  isEnabled: number;
}) => {
  const response = await axios.post(
    "/api/cryptocurrencyStaticOrder",
    request
  );
  return response.data;
};

export const updateCryptocurrencyStaticOrder = async (request: {
  id: number;
  symbol: string;
  targetPrice: number;
  volume: number;
  type: number;
  isEnabled: number;
}) => {
  const response = await axios.put(
    "/api/cryptocurrencyStaticOrder",
    request
  );
  return response.data;
};
