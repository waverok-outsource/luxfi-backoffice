import apiHandler from "@/services/api-handler";
import CryptoAssetRoute from "@/services/route/crypto-asset.route";
import type {
  CryptoAssetResponse,
  CryptoAssetsListResponse,
} from "@/types/crypto-asset.type";

export const fetchCryptoAssets = async (query: string = "") => {
  const { data } = await apiHandler.get<CryptoAssetsListResponse>(
    `${CryptoAssetRoute.assets}${query ? `?${query}` : ""}`,
  );
  return {
    summary: data.data?.summary,
    assets: data.data?.assets ?? [],
  };
};

export const fetchCryptoAsset = async (assetId: string) => {
  const { data } = await apiHandler.get<CryptoAssetResponse>(CryptoAssetRoute.details(assetId));
  return data.data;
};
