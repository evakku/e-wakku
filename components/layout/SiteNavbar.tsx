"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import Navbar from "@/components/navbar/Navbar";
import ArchiveSearchInput from "@/components/navbar/ArchiveSearchInput";
import { UserCircle } from "lucide-react";
import logo from "@/src/assets/logo.png";
import { Suspense } from "react";
import { useNavigationLoading } from "@/components/navigation/NavigationLoadingContext";
import { ALL_ISSUES_PATH, EXTERNAL_BLOG_URL, EXTERNAL_PODCAST_URL } from "@/lib/constants/navigation";
import type { NavLink } from "@/components/navbar/types";

/**
 * SiteNavbar
 *
 * A thin client wrapper that:
 * 1. Reads the current pathname with `usePathname()` (requires Client Component)
 * 2. Wires up site-specific props (logo, links, profile action)
 * 3. Delegates rendering to the fully-reusable <Navbar> component
 *
 * This separation keeps layout.tsx a Server Component while isolating the
 * client-side routing dependency to just this file.
 */

const NAV_LINKS: readonly NavLink[] = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "All Issues", href: ALL_ISSUES_PATH },
  { label: "Blog", href: EXTERNAL_BLOG_URL, external: true },
  { label: "Podcast", href: EXTERNAL_PODCAST_URL, external: true },
  { label: "Contact", href: "/contact" },
] as const;

export default function SiteNavbar() {
  const pathname = usePathname();
  const { startNavigation } = useNavigationLoading();

  return (
    <Navbar
      logo={<EWakkuLogo />}
      links={[...NAV_LINKS]}
      currentPath={pathname}
      profileIcon={<UserCircle size={18} strokeWidth={1.5} aria-hidden />}
      onProfileClick={() => startNavigation("/admin")}
      searchSlot={
        <Suspense fallback={<div className="w-full h-9" />}>
          <ArchiveSearchInput />
        </Suspense>
      }
    />
  );
}

/* ─── Publication logo ──────────────────────────────────────────────────── */

function EWakkuLogo() {
  return (
    <div className="relative h-9 w-32">
      <Image
        src={logo}
        alt="E-Wakku"
        fill
        priority
        sizes="128px"
        className="object-contain select-none"
      />
    </div>
  );
}
