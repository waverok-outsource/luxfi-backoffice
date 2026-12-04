"use client";

import { useId, useState } from "react";
import { toast } from "sonner";

import { ModalRoot } from "@/components/modal";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { InlineError } from "@/module/dashboard/crypto-assets/components/shared";
import {
  blockchainLabel,
  formatCount,
  formatTokenAmount,
} from "@/module/dashboard/crypto-assets/format";
import useCryptoAssetFns from "@/services/functions/crypto-asset.fns";
import {
  CRYPTO_ASSET_REASON_MAX_LENGTH,
  type CryptoAsset,
  type CryptoAssetRef,
} from "@/types/crypto-asset.type";

export type StatusAction =
  | { kind: "activate"; asset: CryptoAssetRef }
  | { kind: "deactivate"; asset: CryptoAssetRef & Pick<CryptoAsset, "wallets"> };

type StatusActionModalProps = {
  action: StatusAction | null;
  onOpenChange: (open: boolean) => void;
  onDone?: (asset: CryptoAsset) => void;
};

/** Mount with a `key` per action so the reason field starts empty each time. */
export function StatusActionModal({ action, onOpenChange, onDone }: StatusActionModalProps) {
  const reasonId = useId();
  const counterId = useId();
  const { setStatus, loading } = useCryptoAssetFns();
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  if (!action) return null;

  const { asset } = action;
  const isDeactivate = action.kind === "deactivate";
  const chain = blockchainLabel(asset.blockchain);
  const trimmedReason = reason.trim();
  const reasonMissing = isDeactivate && !trimmedReason;

  const title = isDeactivate
    ? `Deactivate ${asset.name} (${asset.symbol}) on ${chain}?`
    : `Activate ${asset.name} (${asset.symbol}) on ${chain}?`;

  const submit = async () => {
    setTouched(true);
    if (reasonMissing) return;
    setServerError(null);

    const result = await setStatus(asset.assetId, {
      isActive: !isDeactivate,
      ...(trimmedReason ? { reason: trimmedReason } : {}),
    });

    if (!result.ok) {
      setServerError(result.message);
      return;
    }

    toast.success(
      isDeactivate
        ? `${asset.symbol} on ${chain} deactivated`
        : `${asset.symbol} on ${chain} activated`,
    );
    onDone?.(result.data);
    onOpenChange(false);
  };

  return (
    <ModalRoot
      open
      onOpenChange={(open) => !loading.SET_STATUS && onOpenChange(open)}
      showCloseButton
      closeOnBackdropClick={!loading.SET_STATUS}
      title={title}
      contentClassName="w-[calc(100%-2rem)] max-w-[560px] rounded-[24px] border-none bg-primary-white p-6 pr-16 sm:p-8 sm:pr-20"
    >
      <form
        className="space-y-5"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <p className="text-sm leading-6 text-text-grey">
          {isDeactivate ? <DeactivateBody asset={action.asset} chain={chain} /> : (
            <>
              Customers will be offered {asset.symbol} on {chain}. Sign-up wallets stay off until you
              turn them on.
            </>
          )}
        </p>

        <div className="space-y-2">
          <Label htmlFor={reasonId} className="text-text-black">
            Reason{" "}
            {isDeactivate ? (
              <span className="text-text-red" aria-hidden>
                *
              </span>
            ) : (
              <span className="font-normal text-text-grey">(optional)</span>
            )}
          </Label>
          <Textarea
            id={reasonId}
            value={reason}
            rows={4}
            maxLength={CRYPTO_ASSET_REASON_MAX_LENGTH}
            required={isDeactivate}
            aria-required={isDeactivate}
            aria-invalid={touched && reasonMissing ? true : undefined}
            aria-describedby={counterId}
            placeholder={
              isDeactivate
                ? "e.g. Provider is retiring this token on Solana"
                : "Why is this asset being activated?"
            }
            onChange={(event) => setReason(event.target.value)}
            onBlur={() => setTouched(true)}
          />
          <div className="flex items-start justify-between gap-3 text-xs">
            <span className="text-text-red">
              {touched && reasonMissing ? "Enter a reason for deactivating." : ""}
            </span>
            <span id={counterId} className="shrink-0 text-text-grey" aria-live="polite">
              {reason.length}/{CRYPTO_ASSET_REASON_MAX_LENGTH}
            </span>
          </div>
        </div>

        <InlineError message={serverError} />

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="grey-stroke"
            disabled={loading.SET_STATUS}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant={isDeactivate ? "danger" : "gold"}
            pending={loading.SET_STATUS}
          >
            {isDeactivate ? "Deactivate" : "Activate"}
          </Button>
        </div>
      </form>
    </ModalRoot>
  );
}

function DeactivateBody({
  asset,
  chain,
}: {
  asset: CryptoAssetRef & Pick<CryptoAsset, "wallets">;
  chain: string;
}) {
  const funded = asset.wallets?.fundedWalletCount ?? 0;
  return (
    <>
      Customers won&apos;t be offered {asset.symbol} on {chain}. New customers won&apos;t get this
      wallet. Empty wallets will be hidden.{" "}
      {funded > 0 ? (
        <>
          <strong className="font-semibold text-text-black">
            {formatCount(funded)} {funded === 1 ? "customer still holds" : "customers still hold"}{" "}
            {formatTokenAmount(asset.wallets.totalBalance)} {asset.symbol}
          </strong>
          ; they keep access and can withdraw.
        </>
      ) : (
        <>No customer holds a {asset.symbol} balance on {chain}.</>
      )}
    </>
  );
}
