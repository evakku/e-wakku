import type { Metadata } from "next";
import { Inter, Noto_Serif } from "next/font/google";
import "./globals.css";
import { NavigationLoadingProvider } from "@/components/navigation/NavigationLoadingContext";

/**
 * Root Layout — pure shell
 *
 * Responsibilities:
 * - Load fonts and inject CSS variables
 * - Set root <html> and <body> attributes
 * - Apply global styles
 *
 * Navigation, footer, and page chrome live in route-group layouts:
 *   app/(public)/layout.tsx  → PublicLayout (Navbar + Footer)
 *   app/admin/layout.tsx     → AdminLayout  (Sidebar + Top bar)
 *
 * This keeps the root layout a pure Server Component with zero client-side
 * dependencies.
 */

const inter = Inter({
  variable: "--font-body",
  subsets: ["latin"],
  display: "swap",
});

const notoSerif = Noto_Serif({
  variable: "--font-heading",
  subsets: ["latin"],
  display: "swap",
});

const defaultDescription =
  "E-Wakku is a premier Malayalam digital magazine. Read or download our latest issue online and explore our curated archive of past editions and literary works.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://e-wakku.com"),
  title: {
    default: "E-Wakku | Malayalam Digital Magazine",
    template: "%s | E-Wakku",
  },
  description: defaultDescription,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "E-Wakku | Malayalam Digital Magazine",
    description: defaultDescription,
    url: "/",
    siteName: "E-Wakku",
    type: "website",
    locale: "ml_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "E-Wakku | Malayalam Digital Magazine",
    description: defaultDescription,
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${notoSerif.variable} h-full antialiased`}
      data-scroll-behavior="smooth"
    >
      <body className="min-h-full">
        <NavigationLoadingProvider>{children}</NavigationLoadingProvider>
      </body>
    </html>
  );
}
