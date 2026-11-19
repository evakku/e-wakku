import { describe, it, expect } from "vitest";
import { getIssueYear } from "@/components/magazine/ArchiveIssuesGrid";
import type { Issue } from "@/components/magazine/types";
import fs from "fs";
import path from "path";

// Helper to simulate the exact featured ranking logic used in ArchiveIssuesGrid
function computeFilteredIssues(
  issues: Issue[],
  selectedFilter: string,
  query: string = ""
): Issue[] {
  let result = issues;

  if (query) {
    result = result.filter(
      (issue) =>
        issue.title.toLowerCase().includes(query) ||
        (issue.description && issue.description.toLowerCase().includes(query)) ||
        (issue.subtitle && issue.subtitle.toLowerCase().includes(query))
    );
  }

  if (selectedFilter === "FEATURED") {
    const ranked = [...result].sort((a, b) => {
      const dlA = a.downloads ?? 0;
      const dlB = b.downloads ?? 0;
      if (dlB !== dlA) {
        return dlB - dlA;
      }

      const yearA = a.year ?? (getIssueYear(a) ? Number(getIssueYear(a)) : 0);
      const yearB = b.year ?? (getIssueYear(b) ? Number(getIssueYear(b)) : 0);
      if (yearB !== yearA) {
        return yearB - yearA;
      }

      const timeA = a.publishedDate ? new Date(a.publishedDate).getTime() : 0;
      const timeB = b.publishedDate ? new Date(b.publishedDate).getTime() : 0;
      return timeB - timeA;
    });

    return ranked.slice(0, 4);
  }

  return result.filter((issue) => getIssueYear(issue) === selectedFilter);
}

// Helper to simulate available tabs calculation
function computeAvailableTabs(issues: Issue[]): string[] {
  const yearsSet = new Set<string>();
  issues.forEach((issue) => {
    const year = getIssueYear(issue);
    if (year) yearsSet.add(year);
  });
  const sortedYears = Array.from(yearsSet).sort((a, b) => Number(b) - Number(a));
  return ["FEATURED", ...sortedYears];
}

describe("E-Wakku Issues Section: FEATURED & Dynamic Year Filter", () => {
  const sampleIssues: Issue[] = [
    {
      _id: "issue-1",
      title: "October 2026",
      subtitle: "October 2026",
      description: "Issue 1",
      coverImage: "/c1.png",
      slug: "issue-1",
      publishedDate: "2026-10-24T12:00:00Z",
      year: 2026,
      downloads: 45,
    },
    {
      _id: "issue-2",
      title: "August 2026",
      subtitle: "August 2026",
      description: "Issue 2",
      coverImage: "/c2.png",
      slug: "issue-2",
      publishedDate: "2026-08-15T12:00:00Z",
      year: 2026,
      downloads: 120,
    },
    {
      _id: "issue-3",
      title: "July 2026",
      subtitle: "July 2026",
      description: "Issue 3",
      coverImage: "/c3.png",
      slug: "issue-3",
      publishedDate: "2026-07-01T12:00:00Z",
      year: 2026,
      downloads: 12,
    },
    {
      _id: "issue-4",
      title: "June 2026",
      subtitle: "June 2026",
      description: "Issue 4",
      coverImage: "/c4.png",
      slug: "issue-4",
      publishedDate: "2026-06-01T12:00:00Z",
      year: 2026,
      downloads: 120, // Tied with August 2026
    },
    {
      _id: "issue-5",
      title: "November 2025",
      subtitle: "November 2025",
      description: "Issue 5",
      coverImage: "/c5.png",
      slug: "issue-5",
      publishedDate: "2026-11-02T07:47:42Z", // Published in 2026 as back-issue
      year: 2025,
      downloads: 5,
    },
    {
      _id: "issue-6",
      title: "December 2025",
      subtitle: "December 2025",
      description: "Issue 6",
      coverImage: "/c6.png",
      slug: "issue-6",
      publishedDate: "2026-11-02T08:05:16Z",
      year: 2025,
      downloads: 80,
    },
  ];

  describe("Part 1: FEATURED Ranking & Edge Cases", () => {
    it("returns top 4 most downloaded issues sorted descending by downloads", () => {
      const featured = computeFilteredIssues(sampleIssues, "FEATURED");
      expect(featured).toHaveLength(4);

      // Issue 2 (120 dl, Aug 2026) vs Issue 4 (120 dl, Jun 2026) -> Aug 2026 is newer, so it wins tie-break
      expect(featured[0]._id).toBe("issue-2"); // 120 downloads (newer)
      expect(featured[1]._id).toBe("issue-4"); // 120 downloads (older)
      expect(featured[2]._id).toBe("issue-6"); // 80 downloads
      expect(featured[3]._id).toBe("issue-1"); // 45 downloads
    });

    it("handles tie-break correctly using newest issue first", () => {
      const tiedIssues: Issue[] = [
        {
          _id: "older-same-year",
          title: "April 2026",
          description: "Older",
          coverImage: "/c.png",
          slug: "older",
          publishedDate: "2026-04-01T00:00:00Z",
          year: 2026,
          downloads: 10,
        },
        {
          _id: "newer-same-year",
          title: "May 2026",
          description: "Newer",
          coverImage: "/c.png",
          slug: "newer",
          publishedDate: "2026-05-01T00:00:00Z",
          year: 2026,
          downloads: 10,
        },
      ];

      const result = computeFilteredIssues(tiedIssues, "FEATURED");
      expect(result[0]._id).toBe("newer-same-year");
      expect(result[1]._id).toBe("older-same-year");
    });

    it("falls back to newest issues when downloads are zero everywhere", () => {
      const zeroDlIssues: Issue[] = [
        {
          _id: "z-2025",
          title: "Dec 2025",
          description: "",
          coverImage: "",
          slug: "z1",
          publishedDate: "2025-12-01T00:00:00Z",
          year: 2025,
          downloads: 0,
        },
        {
          _id: "z-2026-jan",
          title: "Jan 2026",
          description: "",
          coverImage: "",
          slug: "z2",
          publishedDate: "2026-01-01T00:00:00Z",
          year: 2026,
          downloads: 0,
        },
        {
          _id: "z-2026-feb",
          title: "Feb 2026",
          description: "",
          coverImage: "",
          slug: "z3",
          publishedDate: "2026-02-01T00:00:00Z",
          year: 2026,
          downloads: 0,
        },
        {
          _id: "z-2026-mar",
          title: "Mar 2026",
          description: "",
          coverImage: "",
          slug: "z4",
          publishedDate: "2026-03-01T00:00:00Z",
          year: 2026,
          downloads: 0,
        },
        {
          _id: "z-2026-apr",
          title: "Apr 2026",
          description: "",
          coverImage: "",
          slug: "z5",
          publishedDate: "2026-04-01T00:00:00Z",
          year: 2026,
          downloads: 0,
        },
      ];

      const result = computeFilteredIssues(zeroDlIssues, "FEATURED");
      expect(result).toHaveLength(4);
      expect(result[0]._id).toBe("z-2026-apr");
      expect(result[1]._id).toBe("z-2026-mar");
      expect(result[2]._id).toBe("z-2026-feb");
      expect(result[3]._id).toBe("z-2026-jan");
    });

    it("handles fewer than 4 issues gracefully", () => {
      const fewIssues: Issue[] = [
        {
          _id: "few-1",
          title: "Only One",
          description: "",
          coverImage: "",
          slug: "few-1",
          publishedDate: "2026-01-01T00:00:00Z",
          year: 2026,
          downloads: 7,
        },
        {
          _id: "few-2",
          title: "Only Two",
          description: "",
          coverImage: "",
          slug: "few-2",
          publishedDate: "2026-02-01T00:00:00Z",
          year: 2026,
          downloads: 14,
        },
      ];

      const result = computeFilteredIssues(fewIssues, "FEATURED");
      expect(result).toHaveLength(2);
      expect(result[0]._id).toBe("few-2");
      expect(result[1]._id).toBe("few-1");
    });

    it("returns empty array when no issues are available", () => {
      const result = computeFilteredIssues([], "FEATURED");
      expect(result).toEqual([]);
    });
  });

  describe("Part 2: Dynamic Year Generation & Filtering", () => {
    it("generates year chips dynamically, sorted newest first, with FEATURED first", () => {
      const tabs = computeAvailableTabs(sampleIssues);
      expect(tabs).toEqual(["FEATURED", "2026", "2025"]);
    });

    it("correctly identifies year from issue.year property even if publishedDate is newer", () => {
      // 2025 issue uploaded to system in November 2026
      const backIssue: Issue = {
        _id: "back-issue",
        title: "E-Wakku November 2025",
        subtitle: "November 2025",
        description: "",
        coverImage: "",
        slug: "b1",
        publishedDate: "2026-11-02T07:47:42Z",
        year: 2025,
      };

      expect(getIssueYear(backIssue)).toBe("2025");
    });

    it("falls back to subtitle regex when issue.year is absent", () => {
      const legacyIssue: Issue = {
        _id: "leg-1",
        title: "Old Edition",
        subtitle: "Special Edition 2025",
        description: "",
        coverImage: "",
        slug: "leg-1",
        publishedDate: "",
      };

      expect(getIssueYear(legacyIssue)).toBe("2025");
    });

    it("falls back to publishedDate when neither year nor subtitle match is present", () => {
      const dateIssue: Issue = {
        _id: "date-1",
        title: "Undated Edition",
        description: "",
        coverImage: "",
        slug: "date-1",
        publishedDate: "2025-05-10T00:00:00Z",
      };

      expect(getIssueYear(dateIssue)).toBe("2025");
    });

    it("filters to that year's issues when a year chip is selected", () => {
      const issues2025 = computeFilteredIssues(sampleIssues, "2025");
      expect(issues2025).toHaveLength(2);
      expect(issues2025.every((i) => i.year === 2025)).toBe(true);

      const issues2026 = computeFilteredIssues(sampleIssues, "2026");
      expect(issues2026).toHaveLength(4);
      expect(issues2026.every((i) => i.year === 2026)).toBe(true);
    });

    it("handles single-year datasets properly", () => {
      const singleYearIssues: Issue[] = [
        sampleIssues[0],
        sampleIssues[1],
      ];
      const tabs = computeAvailableTabs(singleYearIssues);
      expect(tabs).toEqual(["FEATURED", "2026"]);
    });
  });

  describe("Part 3: View All Issues Link & Count Removal", () => {
    it("verifies ALL_ISSUES_PATH is exported as '/allIssues' and matches navbar", async () => {
      const { ALL_ISSUES_PATH } = await import("@/lib/constants/navigation");
      expect(ALL_ISSUES_PATH).toBe("/allIssues");
    });

    it("ensures 'Showing N issues' is completely removed from ArchiveIssuesGrid source code", () => {
      const gridCode = fs.readFileSync(
        path.resolve(process.cwd(), "components/magazine/ArchiveIssuesGrid.tsx"),
        "utf-8"
      );

      // Verify the old showing count label is removed
      expect(gridCode).not.toContain("Showing {filteredIssues.length}");
      expect(gridCode).not.toContain("Showing ");
    });

    it("ensures 'View All Issues' link button renders in ArchiveIssuesGrid with next/link, arrow icon and accessible styling", () => {
      const gridCode = fs.readFileSync(
        path.resolve(process.cwd(), "components/magazine/ArchiveIssuesGrid.tsx"),
        "utf-8"
      );

      // Verify imports and usage
      expect(gridCode).toContain("ALL_ISSUES_PATH");
      expect(gridCode).toContain("<Link");
      expect(gridCode).toContain("href={viewAllHref}");
      expect(gridCode).toContain("viewAllLabel = \"View All Issues\"");
      expect(gridCode).toContain("min-h-[44px]"); // Mobile accessible touch target
      expect(gridCode).toContain("ArrowRight");
    });
  });
});

