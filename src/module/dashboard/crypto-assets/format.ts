import { format, isValid, parseISO } from "date-fns";

import type { CryptoAsset } from "@/types/crypto-asset.type";

/** "solana" → "Solana", "bnb-smart-chain" → "Bnb Smart Chain". */
export function blockchainLabel(blockchain: string | null | undefined) {
  if (!blockchain) return "-";
  return blockchain
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function formatCount(value: number | null | undefined) {
  return (value ?? 0).toLocaleString("en-US");
}

/** Token amounts: up to 8 decimals, trailing zeros trimmed, never converted. */
export function formatTokenAmount(value: number | string | null | undefined) {
  const numeric = typeof value === "string" ? Number(value) : (value ?? 0);
  if (!Number.isFinite(numeric)) return String(value ?? "0");
  return numeric.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 8 });
}

export function formatHeld(asset: Pick<CryptoAsset, "wallets" | "symbol">) {
  return `${formatTokenAmount(asset.wallets?.totalBalance)} ${asset.symbol}`;
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return "-";
  const date = parseISO(value);
  return isValid(date) ? format(date, "d MMM yyyy, HH:mm") : value;
}

export type ProviderState = "enabled" | "disabled" | "not-listed" | "unknown";

export function providerState(provider: CryptoAsset["provider"]): ProviderState {
  if (!provider) return "unknown";
  if (!provider.listed) return "not-listed";
  return provider.enabled ? "enabled" : "disabled";
}

/**
 * Why activation isn't offered, or `null` when it is. The server still has the final say (422),
 * this only avoids offering an action that's bound to fail.
 */
export function activationBlockedReason(
  asset: Pick<CryptoAsset, "provider">,
  providerReachable: boolean | undefined,
) {
  if (providerReachable === false || !asset.provider) {
    return "The custody provider can't be reached right now.";
  }
  if (!asset.provider.listed) return "The custody provider doesn't list this token.";
  if (!asset.provider.enabled) return "Enable this token in the custody provider's dashboard first.";
  return null;
}
