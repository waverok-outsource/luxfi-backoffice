"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, ChevronRight, Coins, Lock, RefreshCw, Search } from "lucide-react";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useURLQuery } from "@/hooks/useUrlQuery";
import { AssetDetailDrawer } from "@/module/dashboard/crypto-assets/components/asset-detail-drawer";
import { CryptoAssetsTable } from "@/module/dashboard/crypto-assets/components/crypto-assets-table";
import { NO_PERMISSION_HINT } from "@/module/dashboard/crypto-assets/components/shared";
import {
  StatusActionModal,
  type StatusAction,
} from "@/module/dashboard/crypto-assets/components/status-action-modal";
import { SyncModal } from "@/module/dashboard/crypto-assets/components/sync-modal";
import { blockchainLabel, formatCount } from "@/module/dashboard/crypto-assets/format";
import { useCryptoAssets } from "@/services/queries/crypto-asset.queries";
import type { CryptoAsset, CryptoAssetsQuery } from "@/types/crypto-asset.type";
import convertObjectToQuery from "@/util/convertObjectToQuery";
import { usePermission } from "@/util/permission";
import route from "@/util/route";

type FilterOption = { value: string; label: string };

const STATUS_OPTIONS: FilterOption[] = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

const AUTO_CREATE_OPTIONS: FilterOption[] = [
  { value: "all", label: "Sign-up: All" },
  { value: "true", label: "Sign-up: On" },
  { value: "false", label: "Sign-up: Off" },
];

const SEARCH_DEBOUNCE_MS = 300;

function pick(value: string | undefined, allowed: string[]) {
  return value && allowed.includes(value) ? value : undefined;
}

export function CryptoAssetsDashboard() {
  const canView = usePermission("viewportfolio");
  const canEdit = usePermission("approveportfolio");
  const router = useRouter();
  const search = useSearchParams().toString();
  const params = useParams<{ assetId?: string }>();
  const openAssetId = params.assetId ? decodeURIComponent(params.assetId) : null;
  const { value, setURLQuery } = useURLQuery<CryptoAssetsQuery>();

  const filters = {
    q: value.q?.trim() || undefined,
    blockchain: value.blockchain || undefined,
    status: pick(value.status, ["active", "inactive"]),
    autoCreate: pick(value.autoCreate, ["true", "false"]),
  };
  const hasFilters = Object.values(filters).some(Boolean);
  const listQuery = convertObjectToQuery(
    Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) as Record<string, string>,
  );

  // Unfiltered list: blockchain options, summary tiles, and "nothing at all" vs "no matches".
  // When no filter is set both hooks share one cache entry, so it's a single request.
  const all = useCryptoAssets("", canView);
  const filtered = useCryptoAssets(listQuery, canView);

  const allAssets = useMemo(() => all.data?.assets ?? [], [all.data]);
  const assets = filtered.data?.assets ?? [];
  const summary = all.data?.summary ?? filtered.data?.summary;
  const providerReachable = filtered.data?.summary?.providerReachable ?? summary?.providerReachable;

  const blockchains = useMemo(
    () =>
      [...new Set(allAssets.map((asset) => asset.blockchain))].sort((a, b) =>
        blockchainLabel(a).localeCompare(blockchainLabel(b)),
      ),
    [allAssets],
  );

  const [syncState, setSyncState] = useState({ open: false, key: 0 });
  const [action, setAction] = useState<{ key: number; value: StatusAction | null }>({
    key: 0,
    value: null,
  });

  const openSync = () => setSyncState((prev) => ({ open: true, key: prev.key + 1 }));
  const withSearch = (path: string) => (search ? `${path}?${search}` : path);
  const openAsset = (asset: CryptoAsset) =>
    router.push(withSearch(route.dashboard.cryptoAsset(asset.assetId)), { scroll: false });
  const closeAsset = () => router.push(withSearch(route.dashboard.cryptoAssets), { scroll: false });

  if (canView === false) {
    return (
      <div className="space-y-4">
        <Header canEdit={false} onSync={openSync} />
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-primary-white px-6 py-16 text-center">
          <Lock className="size-8 text-text-grey" aria-hidden />
          <p className="font-semibold text-text-black">You don&apos;t have access to crypto assets</p>
          <p className="max-w-md text-sm text-text-grey">
            Viewing this screen needs the viewportfolio permission. Ask an administrator to grant it.
          </p>
        </div>
      </div>
    );
  }

  const nothingAtAll = !all.isLoading && !all.error && allAssets.length === 0;
  const noMatches = !filtered.isLoading && hasFilters && assets.length === 0 && !nothingAtAll;
  const loadError = filtered.error ?? all.error;

  return (
    <div className="space-y-4">
      <Header canEdit={canEdit} onSync={openSync} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard title="Total assets" value={formatCount(summary?.total)} isLoading={all.isLoading} />
        <StatCard title="Active" value={formatCount(summary?.active)} isLoading={all.isLoading} />
        <StatCard title="Inactive" value={formatCount(summary?.inactive)} isLoading={all.isLoading} />
        <StatCard
          title="Created at sign-up"
          value={formatCount(summary?.autoCreate)}
          isLoading={all.isLoading}
        />
      </div>

      {providerReachable === false ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl bg-alertSoft-warning px-4 py-3 text-sm text-text-amber"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>
            Couldn&apos;t reach the custody provider. Provider status is unknown and activation is
            unavailable until it&apos;s back.
          </p>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="w-full max-w-md">
          <SearchField />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FilterSelect
            label="Blockchain"
            value={filters.blockchain ?? "all"}
            options={[
              { value: "all", label: "All blockchains" },
              ...blockchains.map((chain) => ({ value: chain, label: blockchainLabel(chain) })),
            ]}
            onChange={(next) => setURLQuery({ blockchain: next === "all" ? undefined : next })}
          />
          <FilterSelect
            label="Status"
            value={filters.status ?? "all"}
            options={STATUS_OPTIONS}
            onChange={(next) => setURLQuery({ status: next === "all" ? undefined : next })}
          />
          <FilterSelect
            label="Create at sign-up"
            value={filters.autoCreate ?? "all"}
            options={AUTO_CREATE_OPTIONS}
            onChange={(next) => setURLQuery({ autoCreate: next === "all" ? undefined : next })}
          />
        </div>
      </div>

      {loadError && !filtered.data ? (
        <div role="alert" className="flex items-start gap-3 rounded-2xl bg-alertSoft-error px-4 py-4 text-sm text-text-red">
          <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden />
          <p>Couldn&apos;t load crypto assets. Refresh the page to try again.</p>
        </div>
      ) : nothingAtAll ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-primary-white px-6 py-16 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-primary-grey-undertone">
            <Coins className="size-8 text-primary-gold-brand" aria-hidden />
          </span>
          <p className="text-base font-semibold text-text-black">No crypto assets yet</p>
          <p className="max-w-md text-sm text-text-grey">
            Sync from the custody provider to pull in the tokens it offers. They arrive inactive so you
            can review them before customers see them.
          </p>
          {canEdit ? (
            <Button type="button" variant="gold" onClick={openSync}>
              <RefreshCw />
              Sync from provider
            </Button>
          ) : null}
        </div>
      ) : noMatches ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl bg-primary-white px-6 py-16 text-center">
          <p className="text-base font-semibold text-text-black">No assets match these filters</p>
          <button
            type="button"
            className="text-sm font-medium text-primary-gold-brand underline underline-offset-4 hover:opacity-80"
            onClick={() =>
              setURLQuery({ q: undefined, blockchain: undefined, status: undefined, autoCreate: undefined })
            }
          >
            Clear filters
          </button>
        </div>
      ) : (
        <CryptoAssetsTable
          assets={assets}
          loading={filtered.isLoading}
          providerReachable={providerReachable}
          canEdit={canEdit}
          onOpen={openAsset}
          onAction={(next) => setAction((prev) => ({ key: prev.key + 1, value: next }))}
        />
      )}

      <AssetDetailDrawer
        assetId={openAssetId}
        fallback={allAssets.find((asset) => asset.assetId === openAssetId)}
        providerReachable={providerReachable}
        canEdit={canEdit}
        onClose={closeAsset}
      />

      <StatusActionModal
        key={action.key}
        action={action.value}
        onOpenChange={(open) => !open && setAction((prev) => ({ ...prev, value: null }))}
      />

      {syncState.open ? (
        <SyncModal
          key={syncState.key}
          open
          blockchains={blockchains}
          onOpenChange={(open) => setSyncState((prev) => ({ ...prev, open }))}
        />
      ) : null}
    </div>
  );
}

function Header({ canEdit, onSync }: { canEdit: boolean; onSync: () => void }) {
  return (
    <div className="space-y-3">
      <nav aria-label="Breadcrumb" className="ml-3 text-sm">
        <ol className="flex items-center gap-1.5 text-text-grey">
          <li>
            <Link href={route.dashboard.assetManagement} className="hover:text-text-black hover:underline">
              Asset Management
            </Link>
          </li>
          <li aria-hidden>
            <ChevronRight className="size-3.5" />
          </li>
          <li aria-current="page" className="font-semibold text-text-black">
            Crypto
          </li>
        </ol>
      </nav>
      <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-white pb-3">
        <DashboardPageHeader
          title="Crypto Assets"
          description="Control which crypto assets customers can hold and receive"
          showBorder={false}
        />
        {canEdit ? (
          <Button type="button" variant="gold" onClick={onSync}>
            <RefreshCw />
            Sync from provider
          </Button>
        ) : (
          <span className="sr-only">{NO_PERMISSION_HINT}</span>
        )}
      </div>
    </div>
  );
}

function SearchField() {
  const { value, setURLQuery } = useURLQuery<CryptoAssetsQuery>();
  const queryValue = value.q ?? "";
  const [internalValue, setInternalValue] = useState(queryValue);
  const debouncedValue = useDebouncedValue(internalValue, SEARCH_DEBOUNCE_MS);

  // Adopt external URL changes (e.g. "Clear filters") without an effect.
  const [prevQueryValue, setPrevQueryValue] = useState(queryValue);
  if (queryValue !== prevQueryValue) {
    setPrevQueryValue(queryValue);
    setInternalValue(queryValue);
  }

  useEffect(() => {
    if (debouncedValue.trim() === queryValue.trim()) return;
    setURLQuery({ q: debouncedValue.trim() || undefined });
  }, [debouncedValue, queryValue, setURLQuery]);

  return (
    <Input
      type="search"
      aria-label="Search crypto assets"
      placeholder="Search name, symbol or ID"
      value={internalValue}
      onChange={(event) => setInternalValue(event.target.value)}
      startAdornment={<Search className="h-5 w-5 text-text-grey" aria-hidden />}
    />
  );
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
}) {
  return (
    <Select value={value} onValueChange={(next) => onChange(next ?? "all")}>
      <SelectTrigger className="w-[170px]" size="sm" aria-label={label}>
        <SelectValue>
          {(selected: string | null) =>
            options.find((option) => option.value === selected)?.label ?? options[0].label
          }
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
