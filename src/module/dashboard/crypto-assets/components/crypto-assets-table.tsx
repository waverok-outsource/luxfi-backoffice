"use client";

import { Fragment, type KeyboardEvent, type MouseEvent } from "react";
import { MoreVertical } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AutoCreateToggle } from "@/module/dashboard/crypto-assets/components/auto-create-toggle";
import {
  BlockchainTag,
  ProviderBadge,
  StatusBadge,
  TokenLogo,
} from "@/module/dashboard/crypto-assets/components/shared";
import type { StatusAction } from "@/module/dashboard/crypto-assets/components/status-action-modal";
import {
  activationBlockedReason,
  blockchainLabel,
  formatCount,
  formatHeld,
} from "@/module/dashboard/crypto-assets/format";
import type { CryptoAsset } from "@/types/crypto-asset.type";

const COLUMNS = [
  "Asset",
  "Blockchain",
  "Status",
  "Provider",
  "Create at sign-up",
  "Customer wallets",
  "Held by customers",
  "Actions",
] as const;

type CryptoAssetsTableProps = {
  assets: CryptoAsset[];
  loading: boolean;
  providerReachable?: boolean;
  canEdit: boolean;
  onOpen: (asset: CryptoAsset) => void;
  onAction: (action: StatusAction) => void;
};

type Group = {
  blockchain: string;
  logoUrl?: string | null;
  label: string;
  assets: CryptoAsset[];
};

function groupByBlockchain(assets: CryptoAsset[]): Group[] {
  const groups = new Map<string, Group>();
  assets.forEach((asset) => {
    const key = asset.blockchain;
    const group = groups.get(key) ?? {
      blockchain: key,
      logoUrl: asset.category?.logoUrl,
      label: blockchainLabel(asset.category?.name || key),
      assets: [],
    };
    group.logoUrl ||= asset.category?.logoUrl;
    group.assets.push(asset);
    groups.set(key, group);
  });
  return [...groups.values()]
    .sort((a, b) => a.label.localeCompare(b.label))
    .map((group) => ({
      ...group,
      assets: [...group.assets].sort((a, b) => a.symbol.localeCompare(b.symbol)),
    }));
}

// Clicks on controls inside a row must not also open the drawer.
const stop = (event: MouseEvent | KeyboardEvent) => event.stopPropagation();

export function CryptoAssetsTable({
  assets,
  loading,
  providerReachable,
  canEdit,
  onOpen,
  onAction,
}: CryptoAssetsTableProps) {
  return (
    <div className="rounded-2xl bg-primary-white">
      <Table className="min-w-[1180px]">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {COLUMNS.map((column) => (
              <TableHead key={column} className={column === "Actions" ? "w-16 text-right" : undefined}>
                {column}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading
            ? Array.from({ length: 6 }, (_, index) => <SkeletonRow key={index} />)
            : groupByBlockchain(assets).map((group) => (
                <Fragment key={group.blockchain}>
                  <TableRow className="bg-primary-grey-undertone hover:bg-primary-grey-undertone">
                    <TableCell colSpan={COLUMNS.length} className="py-2.5">
                      <div className="flex items-center gap-2">
                        <TokenLogo src={group.logoUrl} alt="" className="size-6" />
                        <span className="font-semibold text-text-black">{group.label}</span>
                        <span className="text-xs text-text-grey">
                          {group.assets.length} {group.assets.length === 1 ? "asset" : "assets"}
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                  {group.assets.map((asset) => (
                    <AssetRow
                      key={asset.assetId}
                      asset={asset}
                      providerReachable={providerReachable}
                      canEdit={canEdit}
                      onOpen={onOpen}
                      onAction={onAction}
                    />
                  ))}
                </Fragment>
              ))}
        </TableBody>
      </Table>
    </div>
  );
}

function AssetRow({
  asset,
  providerReachable,
  canEdit,
  onOpen,
  onAction,
}: {
  asset: CryptoAsset;
  providerReachable?: boolean;
  canEdit: boolean;
  onOpen: (asset: CryptoAsset) => void;
  onAction: (action: StatusAction) => void;
}) {
  const blocked = asset.isActive ? null : activationBlockedReason(asset, providerReachable);

  return (
    <TableRow
      tabIndex={0}
      aria-label={`${asset.name} (${asset.symbol}) on ${blockchainLabel(asset.blockchain)}: open details`}
      className="cursor-pointer focus-visible:bg-primary-grey-undertone/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-gold-brand"
      onClick={() => onOpen(asset)}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen(asset);
        }
      }}
    >
      <TableCell>
        <div className="flex items-center gap-3">
          <TokenLogo src={asset.logoUrl} alt="" />
          <div className="min-w-0">
            <p className="font-semibold text-text-black">{asset.name}</p>
            <p className="text-xs text-text-grey">{asset.symbol}</p>
          </div>
        </div>
      </TableCell>
      <TableCell>
        <BlockchainTag blockchain={asset.blockchain} />
      </TableCell>
      <TableCell onClick={stop} onKeyDown={stop}>
        <StatusBadge asset={asset} withReasonTooltip />
      </TableCell>
      <TableCell>
        <ProviderBadge provider={asset.provider} />
      </TableCell>
      <TableCell onClick={stop} onKeyDown={stop}>
        <AutoCreateToggle asset={asset} canEdit={canEdit} />
      </TableCell>
      <TableCell className="text-sm">
        {formatCount(asset.wallets?.walletCount)} wallets
        <span className="text-text-grey"> · {formatCount(asset.wallets?.fundedWalletCount)} funded</span>
      </TableCell>
      <TableCell className="font-medium tabular-nums">{formatHeld(asset)}</TableCell>
      <TableCell className="text-right" onClick={stop} onKeyDown={stop}>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9 rounded-xl"
                aria-label={`Actions for ${asset.name} (${asset.symbol})`}
              />
            }
          >
            <MoreVertical className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem onClick={() => onOpen(asset)}>View details</DropdownMenuItem>
            {canEdit ? (
              asset.isActive ? (
                <DropdownMenuItem
                  variant="destructive"
                  className="text-text-red"
                  onClick={() => onAction({ kind: "deactivate", asset })}
                >
                  Deactivate
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  disabled={Boolean(blocked)}
                  onClick={() => onAction({ kind: "activate", asset })}
                >
                  <span className="flex flex-col">
                    Activate
                    {blocked ? <span className="text-xs text-text-grey">{blocked}</span> : null}
                  </span>
                </DropdownMenuItem>
              )
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  );
}

function SkeletonRow() {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell>
        <div className="flex items-center gap-3">
          <Skeleton className="size-8 rounded-full" />
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3 w-12" />
          </div>
        </div>
      </TableCell>
      {["w-16", "w-16", "w-24", "w-10", "w-36", "w-28", "w-6"].map((width, index) => (
        <TableCell key={index}>
          <Skeleton className={`h-4 rounded-full ${width}`} />
        </TableCell>
      ))}
    </TableRow>
  );
}
