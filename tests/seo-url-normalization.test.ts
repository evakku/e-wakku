import { describe, it, expect, vi, afterEach } from "vitest";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";

// Mock Supabase client to test dynamic issue generation in sitemap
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
          order: () => Promise.resolve({
            data: [
              { id: "11111111-1111-1111-1111-111111111111", published_at: "2026-10-01T00:00:00.000Z" },
              { id: "22222222-2222-2222-2222-222222222222", published_at: null },
            ],
            error: null,
          }),
        }),
      }),
    }),
  }),
}));

describe("SEO & Sitemap URL Normalization", () => {
  const originalEnv = process.env.NEXT_PUBLIC_SITE_URL;

  afterEach(() => {
    process.env.NEXT_PUBLIC_SITE_URL = originalEnv;
  });

  describe("robots()", () => {
    it("generates correct sitemap directive without trailing slash corruption when NEXT_PUBLIC_SITE_URL has trailing slash", () => {
      process.env.NEXT_PUBLIC_SITE_URL = "https://e-wakku.vercel.app/";
      const result = robots();
      expect(result.sitemap).toBe("https://e-wakku.vercel.app/sitemap.xml");
      expect(result.sitemap).not.toContain("//sitemap.xml");
    });

    it("generates correct sitemap directive when NEXT_PUBLIC_SITE_URL lacks trailing slash", () => {
      process.env.NEXT_PUBLIC_SITE_URL = "https://e-wakku.vercel.app";
      const result = robots();
      expect(result.sitemap).toBe("https://e-wakku.vercel.app/sitemap.xml");
    });

    it("falls back cleanly to default domain when NEXT_PUBLIC_SITE_URL is unset", () => {
      delete process.env.NEXT_PUBLIC_SITE_URL;
      const result = robots();
      expect(result.sitemap).toBe("https://e-wakku.com/sitemap.xml");
    });
  });

  describe("sitemap()", () => {
    it("generates static and dynamic URLs without double-slash corruption when NEXT_PUBLIC_SITE_URL has trailing slash", async () => {
      process.env.NEXT_PUBLIC_SITE_URL = "https://e-wakku.vercel.app/";
      const entries = await sitemap();

      // Check all entries have valid URLs without double slashes in paths
      for (const entry of entries) {
        expect(entry.url).not.toMatch(/https:\/\/e-wakku\.vercel\.app\/\//);
      }

      // Check specific canonical URLs
      const urls = entries.map((e) => e.url);
      expect(urls).toContain("https://e-wakku.vercel.app");
      expect(urls).toContain("https://e-wakku.vercel.app/allIssues");
      expect(urls).toContain("https://e-wakku.vercel.app/about");
      expect(urls).toContain("https://e-wakku.vercel.app/contact");
      expect(urls).toContain("https://e-wakku.vercel.app/privacy");
      expect(urls).toContain("https://e-wakku.vercel.app/terms");
      expect(urls).toContain("https://e-wakku.vercel.app/issue/11111111-1111-1111-1111-111111111111");
    });

    it("generates correct URLs when NEXT_PUBLIC_SITE_URL lacks trailing slash", async () => {
      process.env.NEXT_PUBLIC_SITE_URL = "https://e-wakku.vercel.app";
      const entries = await sitemap();
      const urls = entries.map((e) => e.url);
      expect(urls).toContain("https://e-wakku.vercel.app/allIssues");
      expect(urls).toContain("https://e-wakku.vercel.app/issue/11111111-1111-1111-1111-111111111111");
    });
  });
});
