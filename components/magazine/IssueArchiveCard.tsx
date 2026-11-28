
"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { BookOpen, ArrowRight } from "lucide-react";
import { fadeUpVariants } from "@/lib/animations";
import { getImageUrl } from "@/lib/utils/image";

import type { Issue } from "./types";

interface IssueArchiveCardProps {
  issue: Issue;
  className?: string;
  from?: "home" | "archive";
  priority?: boolean;
}

function formatMonthYear(issue: Issue): string | null {
  if (issue.subtitle) {
    return issue.subtitle;
  }
  if (issue.publishedDate) {
    try {
      const d = new Date(issue.publishedDate);
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString("en-US", {
          month: "long",
          year: "numeric",
        });
      }
    } catch { }
  }
  return null;
}

export default function IssueArchiveCard({
  issue,
  className,
  from,
  priority = false,
}: IssueArchiveCardProps) {
  const shouldReduceMotion = useReducedMotion() ?? false;
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const baseImageUrl = getImageUrl(issue.coverImage);
  const thumbUrl =
    baseImageUrl.endsWith(".webp") && !baseImageUrl.endsWith("-thumb.webp")
      ? baseImageUrl.replace(/\.webp$/, "-thumb.webp")
      : baseImageUrl;
  const [currentImgUrl, setCurrentImgUrl] = useState(thumbUrl);
  const slugStr = typeof issue.slug === "string" ? issue.slug : issue.slug?.current || issue._id || "";
  const dateStr = formatMonthYear(issue);
  const issueHref = from ? `/issue/${slugStr}?from=${from}` : `/issue/${slugStr}`;

  return (
    <motion.article
      variants={fadeUpVariants(shouldReduceMotion)}
      className={`relative hover:z-20 transition-[z-index] ${className ?? "w-full h-full max-w-[330px] sm:max-w-none mx-auto"}`}
    >
      <Link
        href={issueHref}
        className="group relative flex h-full flex-col rounded-[20px] border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-slate-300 hover:shadow-xl hover:shadow-slate-200/80 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:ring-offset-2 z-10 hover:z-20"
      >
        {/* Outer Layout Slot (holds the space in the card flow, aspect-[210/297]) */}
        <div className="relative aspect-[210/297] w-full shrink-0">
          {/* Unclipped Zooming Cover Frame (scales outside layout slot on hover/focus) */}
          <div
            className={`absolute inset-0 rounded-xl overflow-hidden bg-[#F8FAFC] border border-slate-200/70 flex items-center justify-center shadow-sm transition-all duration-300 ease-out group-hover:shadow-xl group-hover:border-slate-300 origin-center motion-reduce:transform-none z-10 group-hover:z-20 ${
              !shouldReduceMotion ? "group-hover:scale-[1.06] group-focus-visible:scale-[1.06]" : ""
            }`}
          >
            {currentImgUrl && !imageError ? (
              <>
                {!imageLoaded && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 skeleton-shimmer z-0"
                  />
                )}
                <Image
                  src={currentImgUrl}
                  alt={`Cover of ${issue.title}`}
                  fill
                  priority={priority}
                  sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 280px"
                  onLoad={() => setImageLoaded(true)}
                  onError={() => {
                    if (currentImgUrl !== baseImageUrl) {
                      setCurrentImgUrl(baseImageUrl);
                    } else {
                      setImageError(true);
                    }
                  }}
                  className={`object-contain object-center transition-opacity duration-300 ${
                    imageLoaded ? "opacity-100" : "opacity-0"
                  }`}
                />
              </>
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 p-4 text-center text-xs font-light text-slate-400">
                <BookOpen className="size-6 text-slate-400 stroke-[1.5]" />
                <span>No cover image</span>
              </div>
            )}
          </div>
        </div>

        {/* Card Content Area */}
        <div className="flex flex-1 flex-col pt-4 sm:pt-5">
          {/* Issue Title */}
          <h3 className="line-clamp-2 font-heading text-lg sm:text-xl font-bold leading-snug text-[#0F172A] transition-colors duration-200 group-hover:text-[#047857]">
            {issue.title}
          </h3>

          {/* Description */}
          {issue.description && (
            <p className="mt-2.5 line-clamp-2 text-xs sm:text-sm font-normal leading-relaxed text-[#475569] flex-1">
              {issue.description}
            </p>
          )}

          {/* Month & Year */}
          {dateStr && (
            <p className="mt-3 text-xs font-semibold text-[#047857] tracking-wide">
              {dateStr}
            </p>
          )}

          {/* Read More Button */}
          <div className="mt-4 pt-2">
            <div
              className="inline-flex items-center gap-2 rounded-xl bg-[#F1F5F9] group-hover:bg-[#047857] border border-[#CBD5E1] group-hover:border-[#047857] px-4 py-2.5 text-xs font-semibold text-[#0F172A] group-hover:text-white transition-all duration-200 shadow-sm"
            >
              <span>Read More</span>
              <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-1" />
            </div>
          </div>
        </div>
      </Link>
    </motion.article>
  );
}