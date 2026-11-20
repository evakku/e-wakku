import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

describe("Homepage Accessibility Audit Remediation", () => {
  describe("1. aria-required-children", () => {
    it("ensures Navbar <li> elements do not have role='none' so they retain native listitem semantics inside <ul role='list'>", () => {
      const filePath = path.resolve(process.cwd(), "components/navbar/Navbar.tsx");
      const code = fs.readFileSync(filePath, "utf-8");

      expect(code).toContain('<ul role="list"');
      // Ensure <li ... role="none"> was removed
      expect(code).not.toMatch(/<li[^>]*role=["']none["']/);
    });

    it("ensures FooterLinks <li> elements do not have role='none' inside <ul role='list'>", () => {
      const filePath = path.resolve(process.cwd(), "components/footer/FooterLinks.tsx");
      const code = fs.readFileSync(filePath, "utf-8");

      expect(code).toContain('<ul\n          role="list"');
      expect(code).not.toMatch(/<motion\.li[^>]*role=["']none["']/);
    });

    it("ensures MobileMenu <li> elements do not have role='none' inside <ul role='list'>", () => {
      const filePath = path.resolve(process.cwd(), "components/navbar/MobileMenu.tsx");
      const code = fs.readFileSync(filePath, "utf-8");

      expect(code).toContain('<ul role="list"');
      expect(code).not.toMatch(/<motion\.li[^>]*role=["']none["']/);
    });
  });

  describe("2. color-contrast (WCAG AA >= 4.5:1 on white)", () => {
    it("uses #047857 (contrast 5.48:1 on #ffffff) for active NavItem instead of low-contrast #059669 (3.76:1)", () => {
      const filePath = path.resolve(process.cwd(), "components/navbar/NavItem.tsx");
      const code = fs.readFileSync(filePath, "utf-8");

      expect(code).toContain("text-[#047857]");
      expect(code).not.toContain("text-[#059669]");
    });

    it("uses #047857 for publication date text in IssueArchiveCard instead of low-contrast #059669", () => {
      const filePath = path.resolve(process.cwd(), "components/magazine/IssueArchiveCard.tsx");
      const code = fs.readFileSync(filePath, "utf-8");

      expect(code).toContain("text-[#047857] tracking-wide");
      expect(code).not.toContain("text-[#059669] tracking-wide");
    });
  });

  describe("3. heading-order (sequential h1 -> h2 -> h3)", () => {
    it("ensures ArchiveIssuesGrid renders a semantic h2 heading above card h3 headings in the default view", () => {
      const filePath = path.resolve(process.cwd(), "components/magazine/ArchiveIssuesGrid.tsx");
      const code = fs.readFileSync(filePath, "utf-8");

      expect(code).toContain('<h2 className="sr-only">{title}</h2>');
    });
  });

  describe("4. label-content-name-mismatch (WCAG 2.5.3 Label in Name)", () => {
    it("ensures HomeHero Download button accessible name begins with visible text 'Download Issue'", () => {
      const filePath = path.resolve(process.cwd(), "components/magazine/HomeHero.tsx");
      const code = fs.readFileSync(filePath, "utf-8");

      expect(code).toContain("Download Issue - ${issue.title}");
      expect(code).not.toContain("Download PDF of ${issue.title}");
    });

    it("ensures HomeHero Read Online button accessible name begins with visible text 'Read Online'", () => {
      const filePath = path.resolve(process.cwd(), "components/magazine/HomeHero.tsx");
      const code = fs.readFileSync(filePath, "utf-8");

      expect(code).toContain("Read Online - ${issue.title}");
      expect(code).not.toContain("Read ${issue.title} online");
    });

    it("ensures IssueArchiveCard removes mismatching 'View issue:' aria-label on card link", () => {
      const filePath = path.resolve(process.cwd(), "components/magazine/IssueArchiveCard.tsx");
      const code = fs.readFileSync(filePath, "utf-8");

      expect(code).not.toContain("aria-label={`View issue: ${issue.title}`}");
    });
  });
});

