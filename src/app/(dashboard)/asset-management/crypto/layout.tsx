import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";

import { CryptoAssetsDashboard } from "@/module/dashboard/crypto-assets";

export const metadata: Metadata = {
  title: "Crypto Assets",
};

// The screen lives in the layout so it stays mounted when the detail drawer opens at
// /asset-management/crypto/:assetId. The child pages render nothing; the screen reads the
// assetId param and opens the drawer itself.
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <CryptoAssetsDashboard />
      {children}
    </Suspense>
  );
}
