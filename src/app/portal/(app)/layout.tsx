import type { Metadata } from "next";
import { PortalShell } from "@/components/portal/portal-shell";

/** Signed-in pages are private to each account: keep them out of search. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function PortalAppLayout({ children }: LayoutProps<"/portal">) {
  return <PortalShell>{children}</PortalShell>;
}
