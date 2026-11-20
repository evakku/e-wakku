import type { Metadata } from "next";
import AdminLayoutClient from "./AdminLayoutClient";

/**
 * Admin Route Layout (Server Component)
 *
 * Provides root-level security and indexing prevention for all admin routes:
 * Sets robots to noindex, nofollow, and nocache so admin pages are never indexed.
 */
export const metadata: Metadata = {
  title: {
    default: "Admin Portal | E-Wakku",
    template: "%s | Admin — E-Wakku",
  },
  description: "E-Wakku editorial and magazine administration portal.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function AdminGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminLayoutClient>{children}</AdminLayoutClient>;
}
