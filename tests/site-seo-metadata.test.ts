import { describe, it, expect, vi } from "vitest";

vi.mock("next/font/google", () => ({
  Inter: () => ({ variable: "--font-body" }),
  Noto_Serif: () => ({ variable: "--font-heading" }),
}));

vi.mock("@/lib/supabase/config", () => ({
  getSupabaseConfig: () => ({
    url: "https://test.supabase.co",
    anonKey: "test-anon-key",
  }),
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          order: () =>
            Promise.resolve({
              data: [
                {
                  id: "test-uuid-1",
                  published_at: "2026-08-01T00:00:00Z",
                },
              ],
              error: null,
            }),
        }),
      }),
    }),
  }),
}));

import { metadata as rootMetadata } from "@/app/layout";
import { metadata as allIssuesMetadata } from "@/app/(public)/allIssues/page";
import { metadata as privacyMetadata } from "@/app/(public)/privacy/page";
import { metadata as termsMetadata } from "@/app/(public)/terms/page";
import { metadata as adminMetadata } from "@/app/admin/layout";
import { generateMetadata as generateHomeMetadata } from "@/app/(public)/page";
import { generateMetadata as generateAboutMetadata } from "@/app/(public)/about/page";
import { generateMetadata as generateContactMetadata } from "@/app/(public)/contact/page";
import { generateMetadata as generateIssueMetadata } from "@/app/(public)/issue/[slug]/page";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";

vi.mock("@/lib/queries/issue", () => ({
  getLatestIssue: vi.fn().mockResolvedValue({
    id: "test-uuid-latest",
    title: "E-Wakku October 2026",
    subtitle: "October 2026",
    description: "Latest edition description for testing.",
    cover_image_url: "https://example.com/cover.jpg",
    published_at: "2026-10-01T00:00:00Z",
  }),
  getAllPublishedIssues: vi.fn().mockResolvedValue([
    {
      id: "test-uuid-1",
      title: "E-Wakku Issue 1",
      published_at: "2026-08-01T00:00:00Z",
    },
  ]),
  getIssueById: vi.fn().mockImplementation(async (slug: string) => {
    if (slug === "valid-slug") {
      return {
        id: "valid-slug",
        title: "E-Wakku Special Issue",
        subtitle: "Summer 2026",
        description: "Curated thoughts and digital literacy edition.",
        cover_image_url: "https://example.com/special.jpg",
        pdf_url: "https://example.com/special.pdf",
        published_at: "2026-07-01T00:00:00Z",
        year: 2026,
      };
    }
    return null;
  }),
}));

describe("Site-Wide SEO & Metadata Integration", () => {
  describe("1. Root Layout Metadata (app/layout.tsx)", () => {
    it("defines title template, default title, and valid metadataBase", () => {
      expect(rootMetadata.title).toEqual({
        default: "E-Wakku | Malayalam Digital Magazine",
        template: "%s | E-Wakku",
      });
      expect(rootMetadata.metadataBase).toBeInstanceOf(URL);
    });

    it("has a descriptive root meta description between 120 and 160 characters", () => {
      const desc = rootMetadata.description as string;
      expect(desc).toBeDefined();
      expect(desc.length).toBeGreaterThanOrEqual(120);
      expect(desc.length).toBeLessThanOrEqual(160);
      expect(desc.toLowerCase()).toContain("malayalam digital magazine");
    });

    it("configures default OpenGraph and Twitter cards", () => {
      const og = rootMetadata.openGraph as Record<string, unknown> | undefined;
      const tw = rootMetadata.twitter as Record<string, unknown> | undefined;
      expect(og?.type).toBe("website");
      expect(og?.siteName).toBe("E-Wakku");
      expect(tw?.card).toBe("summary_large_image");
    });
  });

  describe("2. Homepage Metadata (app/(public)/page.tsx)", () => {
    it("generates homepage metadata with a 120-160 char description mentioning magazine and downloads", async () => {
      const meta = await generateHomeMetadata();
      const desc = meta.description as string;

      expect(desc).toBeDefined();
      expect(desc.length).toBeGreaterThanOrEqual(120);
      expect(desc.length).toBeLessThanOrEqual(160);
      expect(desc.toLowerCase()).toContain("malayalam digital magazine");
      expect(desc.toLowerCase()).toContain("download");
      expect(desc.toLowerCase()).toContain("archive");
    });

    it("has canonical URL pointing to '/'", async () => {
      const meta = await generateHomeMetadata();
      expect(meta.alternates?.canonical).toBe("/");
    });
  });

  describe("3. Public Pages Metadata", () => {
    it("About page metadata has 120-160 char description and canonical '/about'", async () => {
      const meta = await generateAboutMetadata();
      const desc = meta.description as string;

      expect(desc.length).toBeGreaterThanOrEqual(120);
      expect(desc.length).toBeLessThanOrEqual(160);
      expect(meta.alternates?.canonical).toBe("/about");
    });

    it("Contact page metadata has 120-160 char description and canonical '/contact'", async () => {
      const meta = await generateContactMetadata();
      const desc = meta.description as string;

      expect(desc.length).toBeGreaterThanOrEqual(120);
      expect(desc.length).toBeLessThanOrEqual(160);
      expect(meta.alternates?.canonical).toBe("/contact");
    });

    it("All Issues page metadata has 120-160 char description and canonical '/allIssues'", () => {
      const desc = allIssuesMetadata.description as string;

      expect(desc.length).toBeGreaterThanOrEqual(120);
      expect(desc.length).toBeLessThanOrEqual(160);
      expect(allIssuesMetadata.alternates?.canonical).toBe("/allIssues");
    });

    it("Privacy Policy has unique 120-160 char description and canonical '/privacy'", () => {
      const desc = privacyMetadata.description as string;
      expect(desc.length).toBeGreaterThanOrEqual(120);
      expect(desc.length).toBeLessThanOrEqual(160);
      expect(privacyMetadata.alternates?.canonical).toBe("/privacy");
    });

    it("Terms of Use has unique 120-160 char description and canonical '/terms'", () => {
      const desc = termsMetadata.description as string;
      expect(desc.length).toBeGreaterThanOrEqual(120);
      expect(desc.length).toBeLessThanOrEqual(160);
      expect(termsMetadata.alternates?.canonical).toBe("/terms");
    });
  });

  describe("4. Dynamic Issue Page Metadata (app/(public)/issue/[slug]/page.tsx)", () => {
    it("generates metadata from real issue data with a 120-160 char description and canonical", async () => {
      const meta = await generateIssueMetadata({
        params: Promise.resolve({ slug: "valid-slug" }),
      });

      expect(meta.title).toBe("E-Wakku Special Issue");
      const desc = meta.description as string;
      expect(desc.length).toBeGreaterThanOrEqual(120);
      expect(desc.length).toBeLessThanOrEqual(160);
      expect(meta.alternates?.canonical).toBe("/issue/valid-slug");
      const og = meta.openGraph as Record<string, unknown> | undefined;
      expect(og?.type).toBe("article");
    });

    it("returns safe fallback metadata with noindex when issue is not found", async () => {
      const meta = await generateIssueMetadata({
        params: Promise.resolve({ slug: "non-existent-slug" }),
      });

      expect(meta.title).toBe("Issue Not Found");
      const desc = meta.description as string;
      expect(desc.length).toBeGreaterThanOrEqual(120);
      expect(desc.length).toBeLessThanOrEqual(160);
      expect(meta.robots).toEqual({ index: false, follow: true });
    });
  });

  describe("5. Admin Route Indexing Protection", () => {
    it("ensures Admin Layout enforces noindex, nofollow, nocache across all admin pages", () => {
      expect(adminMetadata.robots).toEqual({
        index: false,
        follow: false,
        nocache: true,
      });
    });
  });

  describe("6. Robots & Sitemap Generation", () => {
    it("robots.ts disallows /admin, /admin/, and /api/ while allowing public paths", () => {
      const config = robots();
      const rules = Array.isArray(config.rules) ? config.rules[0] : config.rules;

      expect(rules.disallow).toContain("/admin");
      expect(rules.disallow).toContain("/admin/");
      expect(rules.disallow).toContain("/api/");
      expect(config.sitemap).toMatch(/\/sitemap\.xml$/);
    });

    it("sitemap.ts includes all public pages and excludes admin/api", async () => {
      const entries = await sitemap();
      const urls = entries.map((e) => e.url);

      expect(urls.some((u) => u.endsWith("/allIssues"))).toBe(true);
      expect(urls.some((u) => u.endsWith("/about"))).toBe(true);
      expect(urls.some((u) => u.endsWith("/contact"))).toBe(true);
      expect(urls.some((u) => u.endsWith("/privacy"))).toBe(true);
      expect(urls.some((u) => u.endsWith("/terms"))).toBe(true);
      expect(urls.some((u) => u.includes("/admin"))).toBe(false);
      expect(urls.some((u) => u.includes("/api/"))).toBe(false);
    });
  });
});
