import type { Metadata } from "next";

/** The page is a client component, which cannot export metadata, so it lives here. */
export const metadata: Metadata = {
  title: "Log in",
  description:
    "Log in to Serendib Learn to book Sinhala and Tamil lessons, see your calendar and open your homework.",
  alternates: { canonical: "/portal/login" },
};

export default function Layout({ children }: LayoutProps<"/portal/login">) {
  return children;
}
