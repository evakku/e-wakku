import type { Metadata } from "next";
import { Section, Container } from "@/components/layout";
import HomeHero from "@/components/magazine/HomeHero";
import IssueArchiveGrid from "@/components/magazine/IssueArchiveGrid";
import EmptyState from "@/components/magazine/EmptyState";
import { getLatestIssue, getAllPublishedIssues } from "@/lib/queries/issue";
import { toMagazineIssue } from "@/lib/queries/issue-adapter";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const HOMEPAGE_TITLE = "E-Wakku | Malayalam Digital Magazine";
const HOMEPAGE_DESCRIPTION =
  "E-Wakku is a premier Malayalam digital magazine. Read or download our latest issue online and explore our curated archive of past editions and literary works.";

// Dynamic metadata generation for SEO
export async function generateMetadata(): Promise<Metadata> {
  let coverUrl = "/images/october-2024.png";
  try {
    const featuredIssue = await getLatestIssue();
    if (featuredIssue?.cover_image_url) {
      coverUrl = featuredIssue.cover_image_url;
    }
  } catch {
    // Graceful fallback to default cover image
  }

  return {
    title: {
      absolute: HOMEPAGE_TITLE,
    },
    description: HOMEPAGE_DESCRIPTION,
    alternates: {
      canonical: "/",
    },
    openGraph: {
      title: HOMEPAGE_TITLE,
      description: HOMEPAGE_DESCRIPTION,
      url: "/",
      siteName: "E-Wakku",
      type: "website",
      images: [
        {
          url: coverUrl,
          width: 1200,
          height: 857,
          alt: "Latest Issue Cover — E-Wakku Malayalam Digital Magazine",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: HOMEPAGE_TITLE,
      description: HOMEPAGE_DESCRIPTION,
      images: [coverUrl],
    },
  };
}

export default async function HomePage() {
  const [featuredIssue, allPublished] = await Promise.all([
    getLatestIssue(),
    getAllPublishedIssues(),
  ]);

  if (!featuredIssue) {
    return (
      <Section variant="hero" bg="white" className="flex flex-1 items-center justify-center">
        <Container size="lg">
          <EmptyState />
        </Container>
      </Section>
    );
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Periodical",
    "name": "E-Wakku",
    "description": HOMEPAGE_DESCRIPTION,
    "inLanguage": "ml",
    "publisher": {
      "@type": "Organization",
      "name": "E-Wakku Publishing",
      "logo": {
        "@type": "ImageObject",
        "url": "https://e-wakku.com/logo.png",
      },
    },
  };

  return (
    <>
      {/* Structured SEO Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="flex flex-col w-full bg-[#F8FAFC]">
        {/* Section 1: Hero / Latest Featured Issue (Centered in section) */}
        <Section variant="hero" bg="white" className="py-16 sm:py-24 lg:py-28">
          <Container size="lg">
            <HomeHero issue={toMagazineIssue(featuredIssue)} />
          </Container>
        </Section>

        {/* Section 2: ISSUES (Featured & by Year) */}
        {allPublished.length > 0 && (
          <Section variant="large" bg="transparent" className="py-16 sm:py-24 lg:py-32">
            <Container size="lg">
              <IssueArchiveGrid
                issues={allPublished.map(toMagazineIssue)}
                title="ISSUES"
                viewAllPlacement="header"
              />
            </Container>
          </Section>
        )}
      </div>
    </>
  );
}