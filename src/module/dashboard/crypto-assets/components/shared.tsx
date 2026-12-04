"use client";

import { useState, type ReactNode } from "react";
import { Coins } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { blockchainLabel, providerState } from "@/module/dashboard/crypto-assets/format";
import type { CryptoAsset } from "@/types/crypto-asset.type";

export const NO_PERMISSION_HINT = "You need the approveportfolio permission to change crypto assets.";

export function TokenLogo({
  src,
  alt,
  className,
}: {
  src?: string | null;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <span
        aria-hidden
        className={cn(
          "inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-grey-stroke/60 text-text-grey",
          className,
        )}
      >
        <Coins className="size-4" />
      </span>
    );
  }

  return (
    // Logos come from arbitrary provider hosts, so next/image's domain allow-list doesn't fit.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={cn("size-8 shrink-0 rounded-full bg-primary-white object-cover", className)}
    />
  );
}

export function BlockchainTag({ blockchain }: { blockchain: string }) {
  return <Badge variant="neutral">{blockchainLabel(blockchain)}</Badge>;
}

export function StatusBadge({
  asset,
  withReasonTooltip = false,
}: {
  asset: Pick<CryptoAsset, "status" | "statusReason">;
  withReasonTooltip?: boolean;
}) {
  if (asset.status === "active") {
    return (
      <Badge variant="success" showStatusDot>
        Active
      </Badge>
    );
  }

  const badge = (
    <Badge variant="disabled" className="bg-alertSoft-disabled text-text-grey" showStatusDot>
      Inactive
    </Badge>
  );

  if (!withReasonTooltip || !asset.statusReason) return badge;

  return (
    <HintTooltip hint={asset.statusReason} label={`Inactive: ${asset.statusReason}`}>
      {badge}
    </HintTooltip>
  );
}

export function ProviderBadge({ provider }: { provider: CryptoAsset["provider"] }) {
  switch (providerState(provider)) {
    case "enabled":
      return <Badge variant="success">Enabled</Badge>;
    case "disabled":
      return (
        <Badge variant="warning" className="text-text-amber">
          Disabled at provider
        </Badge>
      );
    case "not-listed":
      return (
        <Badge variant="error" className="text-text-red">
          Not listed
        </Badge>
      );
    default:
      return (
        <Badge variant="disabled" className="text-text-grey">
          Unknown
        </Badge>
      );
  }
}

/**
 * Wraps content in a focusable span so the hint also shows for disabled controls
 * (disabled elements don't receive hover or focus events).
 */
export function HintTooltip({
  hint,
  label,
  children,
}: {
  hint: ReactNode;
  label?: string;
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            tabIndex={0}
            aria-label={label}
            className="inline-flex rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary-gold-brand/50"
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{hint}</TooltipContent>
    </Tooltip>
  );
}

export function InlineError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl bg-alertSoft-error px-4 py-3 text-sm text-text-red">
      {message}
    </p>
  );
}
