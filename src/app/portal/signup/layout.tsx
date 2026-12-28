import type { Metadata } from "next";

/** The page is a client component, which cannot export metadata, so it lives here. */
export const metadata: Metadata = {
  title: "Sign up",
  description:
    "Create a Serendib Learn account to book live one-to-one Sinhala and Tamil lessons with Sri Lankan tutors.",
  alternates: { canonical: "/portal/signup" },
};

export default function Layout({ children }: LayoutProps<"/portal/signup">) {
  return children;
}
