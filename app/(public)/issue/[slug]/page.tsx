import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getIssueById } from "@/lib/queries/issue";
import { toDetailIssue } from "@/lib/queries/issue-adapter";
import IssueDetailsView from "@/app/issues/[slug]/IssueDetailsView";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface PageProps {
  params: Promise<{ slug: string }>;
}

function buildIssueDescription(
  title: string,
  season?: string,
  year?: number | string,
  desc?: string
): string {
  const dateParts = [season, year].filter(Boolean).join(" ");
  const prefix = dateParts ? `${title} (${dateParts}) — ` : `${title} — `;
  const suffix = " Read online or download this edition of E-Wakku Malayalam digital magazine.";
  const clean = (desc || "").replace(/\s+/g, " ").trim();

  if (clean) {
    const full = `${prefix}${clean}`;
    if (full.length >= 120 && full.length <= 160) {
      return full;
    }
    if (full.length > 160) {
      return full.slice(0, 157) + "...";
    }
    const extended = `${full}.${suffix}`;
    if (extended.length > 160) {
      return extended.slice(0, 157) + "...";
    }
    if (extended.length >= 120) {
      return extended;
    }
  }

  let fallback = `${prefix}Malayalam digital magazine edition.${suffix}`;
  if (fallback.length > 160) {
    return fallback.slice(0, 157) + "...";
  }
  if (fallback.length < 120) {
    fallback += " Browse complete back-issues and literary archives.";
    return fallback.length > 160 ? fallback.slice(0, 157) + "..." : fallback;
  }
  return fallback;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  let row = null;
  try {
    row = await getIssueById(slug);
  } catch {
    // Graceful error fallback
  }

  if (!row) {
    return {
      title: "Issue Not Found",
      description:
        "The requested Malayalam digital magazine issue could not be found. Browse our All Issues archive to find and read published editions.",
      robots: {
        index: false,
        follow: true,
      },
    };
  }

  const issue = toDetailIssue(row);
  const pageTitle = issue.title;
  const pageDescription = buildIssueDescription(
    issue.title,
    issue.season,
    issue.year,
    issue.description
  );
  const canonicalUrl = `/issue/${slug}`;

  return {
    title: pageTitle,
    description: pageDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${pageTitle} | E-Wakku`,
      description: pageDescription,
      url: canonicalUrl,
      images: issue.coverImage
        ? [
            {
              url: issue.coverImage,
              width: 800,
              height: 1067,
              alt: `Cover of ${issue.title} — E-Wakku Malayalam digital magazine`,
            },
          ]
        : [],
      type: "article",
      siteName: "E-Wakku",
    },
    twitter: {
      card: "summary_large_image",
      title: `${pageTitle} | E-Wakku`,
      description: pageDescription,
      images: issue.coverImage ? [issue.coverImage] : [],
    },
  };
}

export default async function IssueSingularPage({ params }: PageProps) {
  const { slug } = await params;
  const row = await getIssueById(slug);

  if (!row) {
    notFound();
  }

  return <IssueDetailsView issue={toDetailIssue(row)} />;
}
