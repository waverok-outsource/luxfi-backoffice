"use client";

import { useId, useState, type ReactNode } from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import axios from "axios";
import { Copy, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { AutoCreateToggle } from "@/module/dashboard/crypto-assets/components/auto-create-toggle";
import {
  BlockchainTag,
  HintTooltip,
  NO_PERMISSION_HINT,
  ProviderBadge,
  StatusBadge,
  TokenLogo,
} from "@/module/dashboard/crypto-assets/components/shared";
import {
  StatusActionModal,
  type StatusAction,
} from "@/module/dashboard/crypto-assets/components/status-action-modal";
import {
  activationBlockedReason,
  blockchainLabel,
  formatCount,
  formatDateTime,
  formatHeld,
  providerState,
} from "@/module/dashboard/crypto-assets/format";
import { useCryptoAsset } from "@/services/queries/crypto-asset.queries";
import type { CryptoAsset } from "@/types/crypto-asset.type";
import getErrorMessage from "@/util/get-error-message";

type AssetDetailDrawerProps = {
  assetId: string | null;
  /** Row from the list, shown while the detail request is in flight. */
  fallback?: CryptoAsset;
  providerReachable?: boolean;
  canEdit: boolean;
  onClose: () => void;
};

export function AssetDetailDrawer({
  assetId,
  fallback,
  providerReachable,
  canEdit,
  onClose,
}: AssetDetailDrawerProps) {
  const { data, isLoading, error } = useCryptoAsset(assetId);
  const asset = data ?? fallback;
  const notFound = axios.isAxiosError(error) && error.response?.status === 404;
  const [action, setAction] = useState<{ key: number; value: StatusAction | null }>({
    key: 0,
    value: null,
  });

  return (
    <DialogPrimitive.Root open={Boolean(assetId)} onOpenChange={(open) => !open && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-overlay-black/40 transition-opacity duration-200 data-starting-style:opacity-0 data-ending-style:opacity-0" />
        <DialogPrimitive.Popup className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[520px] flex-col overflow-hidden border-l border-primary-grey-stroke bg-alertSoft-disabled text-text-black shadow-[-24px_0_64px_rgba(0,0,0,0.18)] outline-none transition-transform duration-200 ease-out data-starting-style:translate-x-full data-ending-style:translate-x-full">
          <div className="flex items-start gap-3 border-b-2 border-white px-6 py-5">
            {asset ? (
              <>
                <TokenLogo src={asset.logoUrl} alt="" className="size-11" />
                <div className="min-w-0 flex-1">
                  <DialogPrimitive.Title className="truncate text-2xl font-semibold leading-tight">
                    {asset.name}
                  </DialogPrimitive.Title>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <span className="text-sm text-text-grey">{asset.symbol}</span>
                    <BlockchainTag blockchain={asset.blockchain} />
                    <StatusBadge asset={asset} />
                  </div>
                </div>
              </>
            ) : (
              <div className="min-w-0 flex-1">
                <DialogPrimitive.Title className="text-2xl font-semibold leading-tight">
                  {notFound ? "Asset not found" : "Crypto asset"}
                </DialogPrimitive.Title>
              </div>
            )}
            <DialogPrimitive.Close
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 shrink-0 rounded-xl border border-primary-grey-stroke bg-primary-white text-text-grey hover:bg-primary-grey-undertone hover:text-text-black"
                >
                  <XIcon />
                  <span className="sr-only">Close</span>
                </Button>
              }
            />
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            {asset ? (
              <AssetDetailBody
                asset={asset}
                providerReachable={providerReachable}
                canEdit={canEdit}
                onAction={(value) => setAction((prev) => ({ key: prev.key + 1, value }))}
              />
            ) : isLoading ? (
              <DrawerSkeleton />
            ) : (
              <p role="alert" className="rounded-2xl bg-primary-white px-4 py-6 text-sm text-text-grey">
                {notFound
                  ? "This crypto asset doesn't exist or was removed."
                  : getErrorMessage(error)}
              </p>
            )}
          </div>

          {/* Rendered inside the drawer so base-ui treats it as a nested dialog (focus returns here). */}
          <StatusActionModal
            key={action.key}
            action={action.value}
            onOpenChange={(open) => !open && setAction((prev) => ({ ...prev, value: null }))}
          />
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function AssetDetailBody({
  asset,
  providerReachable,
  canEdit,
  onAction,
}: {
  asset: CryptoAsset;
  providerReachable?: boolean;
  canEdit: boolean;
  onAction: (action: StatusAction) => void;
}) {
  const toggleId = useId();
  const { copy } = useCopyToClipboard();
  const chain = blockchainLabel(asset.blockchain);
  const blocked = asset.isActive ? null : activationBlockedReason(asset, providerReachable);
  const provider = providerState(asset.provider);

  const statusButton = asset.isActive ? (
    <Button
      type="button"
      variant="danger"
      size="sm"
      onClick={() => onAction({ kind: "deactivate", asset })}
    >
      Deactivate
    </Button>
  ) : (
    <Button
      type="button"
      variant="gold"
      size="sm"
      disabled={Boolean(blocked)}
      onClick={() => onAction({ kind: "activate", asset })}
    >
      Activate
    </Button>
  );

  return (
    <>
      <Section title="Overview">
        <Row label="Asset ID">
          <CopyValue value={asset.assetId} label="asset ID" onCopy={copy} />
        </Row>
        <Row label="Contract address">
          {asset.contractAddress ? (
            <CopyValue value={asset.contractAddress} label="contract address" onCopy={copy} />
          ) : (
            <span className="text-text-grey">Native coin</span>
          )}
        </Row>
        <Row label="Blockchain">{chain}</Row>
      </Section>

      <Section
        title="Availability"
        action={
          canEdit ? (
            blocked ? (
              <HintTooltip hint={blocked} label={`Activate unavailable: ${blocked}`}>
                {statusButton}
              </HintTooltip>
            ) : (
              statusButton
            )
          ) : null
        }
      >
        <Row label="Status">
          <StatusBadge asset={asset} />
        </Row>
        {asset.statusReason ? <Row label="Reason">{asset.statusReason}</Row> : null}
        <p className="text-xs text-text-grey">
          {asset.statusChangedAt
            ? `Last changed by ${asset.statusChangedBy ?? "an admin"} on ${formatDateTime(asset.statusChangedAt)}`
            : "Status hasn't been changed since the asset was added."}
        </p>
      </Section>

      <Section title="Sign-up wallets">
        <div className="flex items-start justify-between gap-4">
          <div>
            <label htmlFor={toggleId} className="text-sm font-semibold text-text-black">
              Create at sign-up
            </label>
            <p className="mt-0.5 text-xs text-text-grey">
              Every new customer gets a {asset.symbol} wallet on {chain}
            </p>
          </div>
          <AutoCreateToggle id={toggleId} asset={asset} canEdit={canEdit} />
        </div>
        {!canEdit ? <p className="text-xs text-text-grey">{NO_PERMISSION_HINT}</p> : null}
      </Section>

      <Section title="Custody provider">
        <Row label="Listed">
          {provider === "unknown" ? "Unknown" : asset.provider?.listed ? "Yes" : "No"}
        </Row>
        <Row label="Status">
          <ProviderBadge provider={asset.provider} />
        </Row>
        {provider === "disabled" ? (
          <p className="rounded-xl bg-alertSoft-warning px-3 py-2 text-xs text-text-amber">
            Enable this token in the custody provider&apos;s dashboard, then come back to activate it.
          </p>
        ) : null}
        {provider === "unknown" ? (
          <p className="text-xs text-text-grey">
            Couldn&apos;t reach the custody provider, so its status is unknown.
          </p>
        ) : null}
      </Section>

      <Section title="Customer exposure">
        <Row label="Customer wallets">{formatCount(asset.wallets?.walletCount)}</Row>
        <Row label="Funded wallets">{formatCount(asset.wallets?.fundedWalletCount)}</Row>
        <Row label="Total held">{formatHeld(asset)}</Row>
      </Section>
    </>
  );
}

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3 rounded-2xl bg-primary-white p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-text-grey">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <span className="shrink-0 text-text-grey">{label}</span>
      <span className="min-w-0 text-right text-text-black">{children}</span>
    </div>
  );
}

function CopyValue({
  value,
  label,
  onCopy,
}: {
  value: string;
  label: string;
  onCopy: (text: string, options?: { successMessage?: string }) => Promise<boolean>;
}) {
  return (
    <span className="inline-flex max-w-full items-center gap-1.5">
      <span className="truncate font-mono text-xs" title={value}>
        {value}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-7 shrink-0 rounded-lg"
        aria-label={`Copy ${label}`}
        onClick={() => void onCopy(value, { successMessage: `Copied ${label}` })}
      >
        <Copy className="size-3.5" />
      </Button>
    </span>
  );
}

function DrawerSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading asset">
      {[0, 1, 2].map((index) => (
        <div key={index} className="space-y-3 rounded-2xl bg-primary-white p-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      ))}
    </div>
  );
}
