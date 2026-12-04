"use client";

import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialogContent, ModalRoot } from "@/components/modal";
import { Switch } from "@/components/ui/switch";
import { HintTooltip, NO_PERMISSION_HINT } from "@/module/dashboard/crypto-assets/components/shared";
import { blockchainLabel } from "@/module/dashboard/crypto-assets/format";
import useCryptoAssetFns from "@/services/functions/crypto-asset.fns";
import type { CryptoAsset } from "@/types/crypto-asset.type";

type AutoCreateToggleProps = {
  asset: Pick<CryptoAsset, "assetId" | "symbol" | "blockchain" | "isActive" | "autoCreate">;
  canEdit: boolean;
  id?: string;
};

/**
 * Turning it off applies straight away; turning it on asks first. The cached row flips
 * optimistically (see `setAutoCreate`) and rolls back if the server refuses.
 */
export function AutoCreateToggle({ asset, canEdit, id }: AutoCreateToggleProps) {
  const { setAutoCreate } = useCryptoAssetFns();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const chain = blockchainLabel(asset.blockchain);
  const label = `Create a ${asset.symbol} wallet on ${chain} for every new customer`;

  const apply = async (next: boolean) => {
    setSaving(true);
    const result = await setAutoCreate(asset.assetId, next);
    setSaving(false);
    setConfirmOpen(false);
    if (result.ok) {
      toast.success(
        next
          ? `New customers will get a ${asset.symbol} wallet on ${chain}`
          : `Sign-up wallets turned off for ${asset.symbol} on ${chain}`,
      );
    }
  };

  const switchEl = (
    <Switch
      id={id}
      aria-label={label}
      checked={asset.autoCreate}
      disabled={!canEdit || !asset.isActive || saving}
      readOnly={!canEdit}
      onCheckedChange={(next) => {
        if (next) setConfirmOpen(true);
        else void apply(false);
      }}
    />
  );

  const hint = !asset.isActive
    ? "Activate the asset first"
    : !canEdit
      ? NO_PERMISSION_HINT
      : null;

  return (
    <>
      {hint ? (
        <HintTooltip hint={hint} label={`${label}: ${hint}`}>
          {switchEl}
        </HintTooltip>
      ) : (
        switchEl
      )}

      {confirmOpen ? (
        <ModalRoot
          open
          onOpenChange={(open) => !saving && setConfirmOpen(open)}
          contentClassName="w-[calc(100%-2rem)] max-w-[460px] rounded-[24px] border-none bg-primary-white p-6 sm:p-8"
        >
          <ConfirmDialogContent
            title="Turn on sign-up wallets?"
            description={`All new customers will get a ${asset.symbol} wallet on ${chain}.`}
            cancelLabel="Cancel"
            confirmLabel="Turn on"
            pending={saving}
            onCancel={() => setConfirmOpen(false)}
            onConfirm={() => void apply(true)}
          />
        </ModalRoot>
      ) : null}
    </>
  );
}
