import { useQuery } from "@tanstack/react-query";

import { fetchCryptoAsset, fetchCryptoAssets } from "@/services/client/crypto-asset.fns";
import keyFactory from "@/util/query-key-factory";

export const useCryptoAssets = (query: string, enabled: boolean = true) =>
  useQuery({
    queryKey: keyFactory.cryptoAssets.list(query),
    queryFn: () => fetchCryptoAssets(query),
    enabled,
  });

export const useCryptoAsset = (assetId: string | null | undefined) =>
  useQuery({
    queryKey: keyFactory.cryptoAssets.details(assetId ?? ""),
    queryFn: () => fetchCryptoAsset(assetId!),
    enabled: Boolean(assetId),
    // A 404 won't fix itself; don't make the drawer wait through retries.
    retry: false,
  });
