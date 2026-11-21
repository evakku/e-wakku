"use client";

import { useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { staggerContainer } from "@/lib/animations";
import { ALL_ISSUES_PATH } from "@/lib/constants/navigation";
import IssueArchiveCard from "./IssueArchiveCard";
import type { Issue } from "./types";

const ITEMS_PER_PAGE = 8;

export interface ArchiveIssuesGridProps {
  issues: Issue[];
  issueSource?: "home" | "archive";
  title?: string;
  showViewAll?: boolean;
  viewAllHref?: string;
  viewAllLabel?: string;
  viewAllPlacement?: "header" | "footer";
  enableFilters?: boolean;
  enablePagination?: boolean;
  defaultFilter?: string;
}

export function getIssueYear(issue: Issue): string | null {
  if (issue.year) {
    return String(issue.year);
  }
  if (issue.subtitle) {
    const match = issue.subtitle.match(/\b(20\d{2}|19\d{2})\b/);
    if (match) return match[1];
  }
  if (issue.publishedDate) {
    const d = new Date(issue.publishedDate);
    const year = d.getFullYear();
    if (!isNaN(year)) return String(year);
  }
  return null;
}

export default function ArchiveIssuesGrid({
  issues,
  issueSource = "archive",
  title = "ISSUES",
  showViewAll = false,
  viewAllHref = ALL_ISSUES_PATH,
  viewAllLabel = "View All Issues",
  enableFilters = !showViewAll,
  enablePagination = !showViewAll,
  defaultFilter = "FEATURED",
}: ArchiveIssuesGridProps) {
  const searchParams = useSearchParams();
  const query = (searchParams?.get("q") ?? "").trim().toLowerCase();

  const gridRef = useRef<HTMLDivElement>(null);
  const [selectedFilter, setSelectedFilter] = useState<string>(defaultFilter);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isPageLoading, setIsPageLoading] = useState<boolean>(false);

  // Extract distinct published years dynamically in descending order
  const availableYears = useMemo(() => {
    const yearsSet = new Set<string>();
    issues.forEach((issue) => {
      const year = getIssueYear(issue);
      if (year) yearsSet.add(year);
    });
    return Array.from(yearsSet).sort((a, b) => Number(b) - Number(a));
  }, [issues]);

  const availableTabs = useMemo(() => {
    return ["FEATURED", ...availableYears];
  }, [availableYears]);

  // Filter issues dynamically by selected tab and search query
  const filteredIssues = useMemo(() => {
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
      // Top 4 most downloaded issues, ordered by download count highest first.
      // Tie-break: newest edition first (year DESC, then publishedDate DESC).
      // Fallback: if zero downloads, newest edition first.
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

    // Filter by year
    return result.filter((issue) => getIssueYear(issue) === selectedFilter);
  }, [issues, selectedFilter, query]);

  const totalPages = Math.ceil(filteredIssues.length / ITEMS_PER_PAGE);

  const paginatedIssues = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredIssues.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredIssues, currentPage]);

  const handleFilterChange = (filter: string) => {
    setSelectedFilter(filter);
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    if (page < 1 || page > totalPages || page === currentPage) return;

    setIsPageLoading(true);
    setCurrentPage(page);

    gridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

    window.setTimeout(() => setIsPageLoading(false), 250);
  };

  if (showViewAll) {
    const displayedIssues = issues.slice(0, 3);
    return (
      <section
        ref={gridRef}
        className="scroll-mt-28 flex flex-col w-full items-center"
        aria-labelledby="archive-title"
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-4 mb-8 sm:mb-10 w-full max-w-[1140px] mx-auto">
          <h2
            id="archive-title"
            className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]"
          >
            {title}
          </h2>
          <Link
            href={viewAllHref}
            className="text-xs sm:text-sm font-semibold text-[#047857] hover:text-[#065f46] transition-colors flex items-center gap-1.5 group focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:outline-none rounded cursor-pointer"
          >
            <span>{viewAllLabel}</span>
            <ArrowRight
              className="size-4 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>

        <div className="w-full max-w-[1140px] mx-auto flex justify-center">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 sm:gap-10 w-full justify-items-center"
          >
            {displayedIssues.map((issue) => (
              <IssueArchiveCard
                key={issue._id}
                issue={issue}
                from={issueSource}
                className="w-full h-full"
              />
            ))}
          </motion.div>
        </div>
      </section>
    );
  }

  return (
    <div ref={gridRef} className="scroll-mt-28 flex flex-col w-full">
      {/* Semantic h2 heading ensuring sequentially-descending heading hierarchy (h1 -> h2 -> h3) */}
      <h2 className="sr-only">{title}</h2>

      {/* Header Bar with Filter Tabs & Result Count */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 w-full border-b border-border/20 pb-3 mb-3">
        {/* Dynamic Year & Featured Filter Tabs */}
        {enableFilters && availableTabs.length > 1 && (
          <div
            className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 max-w-full"
            role="tablist"
            aria-label="Filter issues"
          >
            {availableTabs.map((tab) => {
              const isActive = selectedFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleFilterChange(tab)}
                  className={[
                    "shrink-0 h-8 px-4 rounded-full font-sans text-[11px] font-semibold uppercase tracking-wider transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "bg-card border border-border/30 text-muted-foreground hover:border-border/60 hover:bg-muted hover:text-foreground",
                  ].join(" ")}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        )}

        {/* View All Issues Navigation Link */}
        <div className="flex justify-end shrink-0 self-end sm:self-auto">
          <Link
            href={viewAllHref}
            className="group inline-flex items-center justify-center gap-2 min-h-[44px] sm:min-h-[36px] h-11 sm:h-9 px-4 rounded-full border border-border/60 bg-white hover:bg-muted/80 text-foreground hover:text-[#047857] hover:border-[#047857]/30 text-xs sm:text-sm font-medium transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:ring-offset-2 cursor-pointer shadow-xs active:translate-y-px"
          >
            <span>{viewAllLabel}</span>
            <ArrowRight
              className="size-3.5 sm:size-4 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>

      {filteredIssues.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/30 bg-card/20 px-6 py-16 text-center max-w-md mx-auto my-8">
          <p className="text-sm text-muted-foreground">
            {query
              ? `No published issues found matching "${query}".`
              : selectedFilter === "FEATURED"
              ? "No featured issues available at this time."
              : `No published issues found for ${selectedFilter}.`}
          </p>
        </div>
      ) : (
        <>
          {/* Dynamic Issue Grid — Exactly 4 cards/row */}
          <motion.div
            key={`${selectedFilter}-${currentPage}`}
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
            className={[
              "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-8 sm:gap-y-8 justify-items-center sm:justify-items-stretch transition-opacity duration-200",
              isPageLoading ? "opacity-40" : "opacity-100",
            ].join(" ")}
          >
            {paginatedIssues.map((issue, index) => (
              <IssueArchiveCard
                key={issue._id}
                issue={issue}
                from={issueSource}
                priority={index === 0}
                className="w-full max-w-[330px] sm:max-w-none mx-auto h-full"
              />
            ))}
          </motion.div>

          {/* Pagination Controls */}
          {enablePagination && totalPages > 1 && (
            <div className="mt-16 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1 || isPageLoading}
                className="flex size-10 items-center justify-center rounded-full border border-border/30 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                aria-label="Previous page"
              >
                <ChevronLeft className="size-5" />
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => handlePageChange(page)}
                  disabled={isPageLoading}
                  aria-current={page === currentPage ? "page" : undefined}
                  className={[
                    "min-w-10 rounded-full px-3 py-2 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    page === currentPage
                      ? "bg-primary text-primary-foreground"
                      : "border border-border/30 text-muted-foreground hover:bg-muted hover:text-foreground",
                  ].join(" ")}
                >
                  {page}
                </button>
              ))}

              <button
                type="button"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages || isPageLoading}
                className="flex size-10 items-center justify-center rounded-full border border-border/30 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                aria-label="Next page"
              >
                <ChevronRight className="size-5" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}