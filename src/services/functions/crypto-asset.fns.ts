import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { toast } from "sonner";

import apiHandler from "@/services/api-handler";
import CryptoAssetRoute from "@/services/route/crypto-asset.route";
import type {
  CryptoAsset,
  CryptoAssetResponse,
  CryptoAssetsList,
  CryptoAssetsSyncResponse,
  CryptoAssetsSyncResult,
  SetCryptoAssetStatusPayload,
  SyncCryptoAssetsPayload,
} from "@/types/crypto-asset.type";
import getErrorMessage from "@/util/get-error-message";
import keyFactory from "@/util/query-key-factory";

export type CryptoAssetMutationResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string; httpStatus?: number };

function failure(error: unknown) {
  const message = getErrorMessage(error);
  toast.error(message);
  return {
    ok: false as const,
    message,
    httpStatus: axios.isAxiosError(error) ? error.response?.status : undefined,
  };
}

const useCryptoAssetFns = () => {
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState({ SET_STATUS: false, SYNC: false });

  const loadingFn = (state: keyof typeof loading, value: boolean) => {
    setLoading((prev) => ({ ...prev, [state]: value }));
  };

  const refetchAll = () => queryClient.invalidateQueries({ queryKey: keyFactory.cryptoAssets.all });

  const fns = {
    /**
     * Errors are toasted and also returned, so the modal can show the server's message inline
     * (422: the provider hasn't enabled the token, or can't be reached).
     */
    setStatus: async (
      assetId: string,
      payload: SetCryptoAssetStatusPayload,
    ): Promise<CryptoAssetMutationResult<CryptoAsset>> => {
      loadingFn("SET_STATUS", true);
      try {
        const { data } = await apiHandler.patch<CryptoAssetResponse>(
          CryptoAssetRoute.status(assetId),
          payload,
        );
        await refetchAll();
        return { ok: true, data: data.data };
      } catch (error: unknown) {
        return failure(error);
      } finally {
        loadingFn("SET_STATUS", false);
      }
    },

    /** Optimistic: flips the toggle in every cached list and the detail, and rolls back on error. */
    setAutoCreate: async (
      assetId: string,
      autoCreate: boolean,
    ): Promise<CryptoAssetMutationResult<CryptoAsset>> => {
      await queryClient.cancelQueries({ queryKey: keyFactory.cryptoAssets.all });

      const listSnapshots = queryClient.getQueriesData<CryptoAssetsList>({
        queryKey: keyFactory.cryptoAssets.lists,
      });
      const detailKey = keyFactory.cryptoAssets.details(assetId);
      const detailSnapshot = queryClient.getQueryData<CryptoAsset>(detailKey);

      const patch = (asset: CryptoAsset) =>
        asset.assetId === assetId ? { ...asset, autoCreate } : asset;

      queryClient.setQueriesData<CryptoAssetsList>(
        { queryKey: keyFactory.cryptoAssets.lists },
        (current) => (current ? { ...current, assets: current.assets.map(patch) } : current),
      );
      if (detailSnapshot) queryClient.setQueryData(detailKey, patch(detailSnapshot));

      try {
        const { data } = await apiHandler.patch<CryptoAssetResponse>(
          CryptoAssetRoute.autoCreate(assetId),
          { autoCreate },
        );
        return { ok: true, data: data.data };
      } catch (error: unknown) {
        listSnapshots.forEach(([key, snapshot]) => queryClient.setQueryData(key, snapshot));
        if (detailSnapshot) queryClient.setQueryData(detailKey, detailSnapshot);
        return failure(error);
      } finally {
        await refetchAll();
      }
    },

    sync: async (
      payload: SyncCryptoAssetsPayload,
    ): Promise<CryptoAssetMutationResult<CryptoAssetsSyncResult>> => {
      loadingFn("SYNC", true);
      try {
        const { data } = await apiHandler.post<CryptoAssetsSyncResponse>(
          CryptoAssetRoute.sync,
          payload,
        );
        await refetchAll();
        return {
          ok: true,
          data: {
            added: data.data?.added ?? [],
            alreadyTracked: data.data?.alreadyTracked ?? 0,
            notOfferedByProvider: data.data?.notOfferedByProvider ?? [],
          },
        };
      } catch (error: unknown) {
        return failure(error);
      } finally {
        loadingFn("SYNC", false);
      }
    },
  };

  return { ...fns, loading };
};

export default useCryptoAssetFns;
