const baseUrl = "/v1/crypto-assets";

const CryptoAssetRoute = {
  assets: baseUrl,
  sync: `${baseUrl}/sync`,
  details: (assetId: string) => `${baseUrl}/${encodeURIComponent(assetId)}`,
  status: (assetId: string) => `${baseUrl}/${encodeURIComponent(assetId)}/status`,
  autoCreate: (assetId: string) => `${baseUrl}/${encodeURIComponent(assetId)}/auto-create`,
};

export default CryptoAssetRoute;
