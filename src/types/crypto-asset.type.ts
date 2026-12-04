import type { ApiResponse } from "@/types/global";

export type CryptoAssetStatus = "active" | "inactive";

export const CRYPTO_ASSET_REASON_MAX_LENGTH = 500;

export type CryptoAssetProvider = {
  listed: boolean;
  enabled: boolean;
};

export type CryptoAssetWallets = {
  walletCount: number;
  fundedWalletCount: number;
  totalBalance: number | string;
};

export type CryptoAssetCategory = {
  name: string;
  status: string;
  logoUrl?: string | null;
};

export type CryptoAsset = {
  assetId: string;
  name: string;
  symbol: string;
  blockchain: string;
  /** `null` for a chain's native coin. */
  contractAddress: string | null;
  logoUrl?: string | null;
  status: CryptoAssetStatus;
  isActive: boolean;
  autoCreate: boolean;
  statusReason: string | null;
  statusChangedAt: string | null;
  statusChangedBy: string | null;
  category?: CryptoAssetCategory | null;
  /** `null` when the custody provider couldn't be reached. */
  provider: CryptoAssetProvider | null;
  wallets: CryptoAssetWallets;
  createdAt: string;
  updatedAt: string;
};

export type CryptoAssetsSummary = {
  total: number;
  active: number;
  inactive: number;
  autoCreate: number;
  providerReachable: boolean;
};

export type CryptoAssetsList = {
  summary: CryptoAssetsSummary;
  assets: CryptoAsset[];
};

/** The minimum needed to name an asset in a modal (sync results only carry these). */
export type CryptoAssetRef = Pick<CryptoAsset, "assetId" | "name" | "symbol" | "blockchain">;

export type CryptoAssetsSyncResult = {
  added: CryptoAssetRef[];
  alreadyTracked: number;
  notOfferedByProvider: CryptoAssetRef[];
};

export type CryptoAssetsQuery = {
  q?: string;
  blockchain?: string;
  status?: string;
  autoCreate?: string;
};

export type SetCryptoAssetStatusPayload = {
  isActive: boolean;
  reason?: string;
};

export type SetCryptoAssetAutoCreatePayload = {
  autoCreate: boolean;
};

export type SyncCryptoAssetsPayload = {
  blockchain?: string;
};

export type CryptoAssetsListResponse = ApiResponse<CryptoAssetsList>;
export type CryptoAssetResponse = ApiResponse<CryptoAsset>;
export type CryptoAssetsSyncResponse = ApiResponse<CryptoAssetsSyncResult>;
