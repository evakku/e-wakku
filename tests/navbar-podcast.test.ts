import { describe, it, expect } from "vitest";
import { EXTERNAL_PODCAST_URL } from "@/lib/constants/navigation";
import fs from "fs";
import path from "path";

describe("Navbar Podcast Link Integration", () => {
  it("defines EXTERNAL_PODCAST_URL with the exact Spotify show URL", () => {
    expect(EXTERNAL_PODCAST_URL).toBe(
      "https://open.spotify.com/show/033VFpA7GTKqPheAgrd32S"
    );
  });

  it("registers navigation links in the exact required order: Home, About, All Issues, Blog, Podcast, Contact", () => {
    const siteNavbarPath = path.resolve(process.cwd(), "components/layout/SiteNavbar.tsx");
    const siteNavbarCode = fs.readFileSync(siteNavbarPath, "utf-8");

    // Verify import of constants
    expect(siteNavbarCode).toContain("EXTERNAL_PODCAST_URL");
    expect(siteNavbarCode).toContain("EXTERNAL_BLOG_URL");

    // Extract NAV_LINKS array block
    const navLinksMatch = siteNavbarCode.match(/const NAV_LINKS:[^=]+=\s*(\[[^\]]+\])/);
    expect(navLinksMatch).toBeTruthy();

    const navLinksText = navLinksMatch![1];
    const expectedLabels = ["Home", "About", "All Issues", "Blog", "Podcast", "Contact"];

    // Check that each label appears in the array in order
    let lastIndex = 0;
    expectedLabels.forEach((label) => {
      const labelIndex = navLinksText.indexOf(`label: "${label}"`);
      expect(labelIndex).toBeGreaterThan(-1);
      expect(labelIndex).toBeGreaterThan(lastIndex);
      lastIndex = labelIndex;
    });

    // Check that Podcast is configured as external: true
    expect(navLinksText).toContain(
      '{ label: "Podcast", href: EXTERNAL_PODCAST_URL, external: true }'
    );
  });

  it("ensures NavItem renders external links with target='_blank', rel='noopener noreferrer', and accessible hint", () => {
    const navItemPath = path.resolve(process.cwd(), "components/navbar/NavItem.tsx");
    const navItemCode = fs.readFileSync(navItemPath, "utf-8");

    expect(navItemCode).toContain('target="_blank"');
    expect(navItemCode).toContain('rel="noopener noreferrer"');
    expect(navItemCode).toContain('(opens in a new tab)');
    expect(navItemCode).toContain('sr-only');
  });

  it("ensures MobileMenu renders external links with target='_blank', rel='noopener noreferrer', closes on click, and has accessible hint", () => {
    const mobileMenuPath = path.resolve(process.cwd(), "components/navbar/MobileMenu.tsx");
    const mobileMenuCode = fs.readFileSync(mobileMenuPath, "utf-8");

    expect(mobileMenuCode).toContain('target="_blank"');
    expect(mobileMenuCode).toContain('rel="noopener noreferrer"');
    expect(mobileMenuCode).toContain('onClick={onClose}');
    expect(mobileMenuCode).toContain('(opens in a new tab)');
    expect(mobileMenuCode).toContain('sr-only');
  });

  it("ensures Navbar adjusts link gaps for tablet responsiveness", () => {
    const navbarPath = path.resolve(process.cwd(), "components/navbar/Navbar.tsx");
    const navbarCode = fs.readFileSync(navbarPath, "utf-8");

    // Confirm responsive gap to avoid crowding at tablet breakpoints
    expect(navbarCode).toContain("gap-6 lg:gap-8");
  });
});
