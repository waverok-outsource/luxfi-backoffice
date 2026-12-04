"use client";

import { useId, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

import { ModalRoot } from "@/components/modal";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  BlockchainTag,
  InlineError,
} from "@/module/dashboard/crypto-assets/components/shared";
import {
  StatusActionModal,
  type StatusAction,
} from "@/module/dashboard/crypto-assets/components/status-action-modal";
import { blockchainLabel } from "@/module/dashboard/crypto-assets/format";
import useCryptoAssetFns from "@/services/functions/crypto-asset.fns";
import type { CryptoAssetRef, CryptoAssetsSyncResult } from "@/types/crypto-asset.type";

const ALL_BLOCKCHAINS = "all";

type SyncModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  blockchains: string[];
};

/** Mount with a fresh `key` per opening so the result from the last sync isn't shown again. */
export function SyncModal({ open, onOpenChange, blockchains }: SyncModalProps) {
  const pickerId = useId();
  const { sync, loading } = useCryptoAssetFns();
  const [blockchain, setBlockchain] = useState(ALL_BLOCKCHAINS);
  const [result, setResult] = useState<CryptoAssetsSyncResult | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [activation, setActivation] = useState<{ key: number; action: StatusAction | null }>({
    key: 0,
    action: null,
  });
  const [activatedIds, setActivatedIds] = useState<Set<string>>(new Set());

  const runSync = async () => {
    setServerError(null);
    const result = await sync(blockchain === ALL_BLOCKCHAINS ? {} : { blockchain });
    if (!result.ok) {
      setServerError(result.message);
      return;
    }
    toast.success(
      result.data.added.length
        ? `Sync complete: ${result.data.added.length} new ${result.data.added.length === 1 ? "asset" : "assets"} added`
        : "Sync complete: no new assets",
    );
    setResult(result.data);
  };

  const openActivate = (asset: CryptoAssetRef) =>
    setActivation((prev) => ({ key: prev.key + 1, action: { kind: "activate", asset } }));

  return (
    <ModalRoot
      open={open}
      onOpenChange={(next) => !loading.SYNC && onOpenChange(next)}
      showCloseButton
      closeOnBackdropClick={!loading.SYNC}
      title={result ? "Sync complete" : "Sync from provider"}
      description={
        result
          ? undefined
          : "Pull in tokens the custody provider offers that aren't tracked yet. New tokens arrive inactive so you can review them first."
      }
      contentClassName="w-[calc(100%-2rem)] max-w-[600px] rounded-[24px] border-none bg-primary-white p-6 pr-16 sm:p-8 sm:pr-20"
    >
      {result ? (
        <SyncResultView
          result={result}
          activatedIds={activatedIds}
          onActivate={openActivate}
          onClose={() => onOpenChange(false)}
        />
      ) : (
        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            void runSync();
          }}
        >
          <div className="space-y-2">
            <Label htmlFor={pickerId} className="text-text-black">
              Blockchain <span className="font-normal text-text-grey">(optional)</span>
            </Label>
            <Select value={blockchain} onValueChange={(value) => setBlockchain(value ?? ALL_BLOCKCHAINS)}>
              <SelectTrigger id={pickerId} className="w-full">
                <SelectValue>
                  {(selected: string | null) =>
                    !selected || selected === ALL_BLOCKCHAINS ? "All blockchains" : blockchainLabel(selected)
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_BLOCKCHAINS}>All blockchains</SelectItem>
                {blockchains.map((chain) => (
                  <SelectItem key={chain} value={chain}>
                    {blockchainLabel(chain)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <InlineError message={serverError} />

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="grey-stroke"
              disabled={loading.SYNC}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="gold" pending={loading.SYNC}>
              Sync now
            </Button>
          </div>
        </form>
      )}

      <StatusActionModal
        key={activation.key}
        action={activation.action}
        onOpenChange={(next) => !next && setActivation((prev) => ({ ...prev, action: null }))}
        onDone={(asset) => setActivatedIds((prev) => new Set(prev).add(asset.assetId))}
      />
    </ModalRoot>
  );
}

function SyncResultView({
  result,
  activatedIds,
  onActivate,
  onClose,
}: {
  result: CryptoAssetsSyncResult;
  activatedIds: Set<string>;
  onActivate: (asset: CryptoAssetRef) => void;
  onClose: () => void;
}) {
  const { added, alreadyTracked, notOfferedByProvider } = result;

  return (
    <div className="space-y-5">
      <section className="space-y-3" aria-labelledby="sync-added-heading">
        <h3 id="sync-added-heading" className="text-base font-semibold text-text-black">
          {added.length} new {added.length === 1 ? "asset" : "assets"} added as Inactive
        </h3>
        {added.length ? (
          <ul className="divide-y divide-primary-grey-stroke rounded-2xl border border-primary-grey-stroke">
            {added.map((asset) => (
              <li key={asset.assetId} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-text-black">{asset.name}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-xs text-text-grey">{asset.symbol}</span>
                    <BlockchainTag blockchain={asset.blockchain} />
                  </div>
                </div>
                {activatedIds.has(asset.assetId) ? (
                  <span className="inline-flex items-center gap-1 text-sm font-medium text-alert-success">
                    <CheckCircle2 className="size-4" aria-hidden />
                    Activated
                  </span>
                ) : (
                  <Button
                    type="button"
                    variant="outline-gold"
                    size="sm"
                    aria-label={`Activate ${asset.name} (${asset.symbol}) on ${blockchainLabel(asset.blockchain)}`}
                    onClick={() => onActivate(asset)}
                  >
                    Activate
                  </Button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-text-grey">The provider doesn&apos;t offer anything we aren&apos;t tracking.</p>
        )}
      </section>

      <p className="text-sm text-text-grey">{alreadyTracked.toLocaleString("en-US")} already tracked</p>

      {notOfferedByProvider.length ? (
        <div
          role="note"
          className="flex items-start gap-3 rounded-2xl bg-alertSoft-warning px-4 py-3 text-sm text-text-amber"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <div className="space-y-2">
            <p className="font-semibold">The provider no longer offers these. Consider deactivating them.</p>
            <ul className="list-disc space-y-0.5 pl-5">
              {notOfferedByProvider.map((asset) => (
                <li key={asset.assetId}>
                  {asset.name} ({asset.symbol}) on {blockchainLabel(asset.blockchain)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      <div className="flex justify-end">
        <Button type="button" variant="gold" onClick={onClose}>
          Done
        </Button>
      </div>
    </div>
  );
}
