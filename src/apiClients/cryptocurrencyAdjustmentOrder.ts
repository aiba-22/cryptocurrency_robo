import axios from "axios";

export const findCryptocurrencyAdjustmentOrder = async (): Promise<{
  id: number;
  symbol: string;
  basePrice: number;
  buyPriceAdjustmentRate: number;
  buyVolumeAdjustmentRate: number;
  sellPriceAdjustmentRate: number;
  sellVolumeAdjustmentRate: number;
  isEnabled: number;
} | null> => {
  const response = await axios.get(
    `/api/cryptocurrencyAdjustmentOrder`
  );
  return response.data;
};

export const createCryptocurrencyAdjustmentOrder = async (request: {
  symbol: string;
  basePrice: number;
  buyPriceAdjustmentRate: number;
  buyVolumeAdjustmentRate: number;
  sellPriceAdjustmentRate: number;
  sellVolumeAdjustmentRate: number;
  isEnabled: number;
}) => {
  const response = await axios.post(
    "/api/cryptocurrencyAdjustmentOrder",
    request
  );
  return response.data;
};

export const updateCryptocurrencyAdjustmentOrder = async (request: {
  id: number;
  symbol: string;
  basePrice: number;
  buyPriceAdjustmentRate: number;
  buyVolumeAdjustmentRate: number;
  sellPriceAdjustmentRate: number;
  sellVolumeAdjustmentRate: number;
  isEnabled: number;
}) => {
  const response = await axios.put(
    "/api/cryptocurrencyAdjustmentOrder",
    request
  );
  return response.data;
};
