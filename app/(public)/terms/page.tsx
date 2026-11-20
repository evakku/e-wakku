import type { Metadata } from "next";

const pageTitle = "Terms of Use";
const pageDescription =
  "Review the terms and conditions for reading, downloading, and interacting with content on E-Wakku, the premier Malayalam digital publication platform.";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: {
    canonical: "/terms",
  },
  openGraph: {
    title: `${pageTitle} | E-Wakku`,
    description: pageDescription,
    url: "/terms",
    type: "website",
    siteName: "E-Wakku",
  },
  twitter: {
    card: "summary_large_image",
    title: `${pageTitle} | E-Wakku`,
    description: pageDescription,
  },
};

export default function TermsOfUsePage() {
    return (
        <main className="min-h-screen bg-white">
            <section className="mx-auto max-w-4xl px-6 py-16 sm:px-8 lg:px-10">
                <h1 className="mb-4 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                    Terms of Use
                </h1>

                <p className="mb-10 text-sm text-gray-500">
                    Last Updated: August 31, 2026
                </p>

                <div className="space-y-10 text-sm leading-7 text-gray-600 sm:text-base text-justify">
                    {/* 01 */}
                    <div>
                        <h2 className="mb-3 text-xl font-bold text-gray-900 sm:text-2xl text-left">
                            1. About E-Wakku
                        </h2>

                        <p className="text-justify">
                            E-Wakku is a digital publication platform that provides users
                            with access to novels, issues, and other published materials
                            through the website. Users can browse, view, and read publicly
                            available content without creating an account or logging in. By
                            accessing or using E-Wakku, you agree to follow these Terms of
                            Use and use the website only for lawful and appropriate
                            purposes.
                        </p>
                    </div>

                    {/* 02 */}
                    <div>
                        <h2 className="mb-3 text-xl font-bold text-gray-900 sm:text-2xl text-left">
                            2. Acceptable Use
                        </h2>

                        <p className="text-justify">
                            Users must not use E-Wakku for illegal, harmful, or unauthorized
                            activities. You must not attempt to gain unauthorized access to
                            the website or its systems, interfere with the normal operation
                            of the platform, introduce malicious software, abuse website
                            resources, or attempt to obtain restricted administrative
                            information. You must also not use automated methods to
                            excessively scrape, copy, or download website content without
                            appropriate authorization.
                        </p>
                    </div>

                    {/* 03 */}
                    <div>
                        <h2 className="mb-3 text-xl font-bold text-gray-900 sm:text-2xl text-left">
                            3. Intellectual Property
                        </h2>

                        <p className="text-justify">
                            Novels, articles, images, issue covers, logos, graphics, text,
                            website design, and other materials available on E-Wakku may be
                            protected by copyright or other intellectual property laws.
                            Unless explicitly permitted, users may view and read publicly
                            available content for personal and non-commercial purposes but
                            may not reproduce, modify, distribute, sell, republish, or
                            commercially use the content without permission from the
                            appropriate copyright owner.
                        </p>
                    </div>

                    {/* 04 */}
                    <div>
                        <h2 className="mb-3 text-xl font-bold text-gray-900 sm:text-2xl text-left">
                            4. Content and Availability
                        </h2>

                        <p className="text-justify">
                            Content published on E-Wakku may be provided by authors,
                            contributors, editors, administrators, or other authorized
                            individuals. The opinions and views expressed in individual
                            publications belong to their respective authors unless otherwise
                            stated. E-Wakku may add, update, correct, replace, temporarily
                            restrict, or remove content at any time. We also do not guarantee
                            that the website or every published issue will always be
                            available without interruption.
                        </p>
                    </div>

                    {/* 05 */}
                    <div>
                        <h2 className="mb-3 text-xl font-bold text-gray-900 sm:text-2xl text-left">
                            5. Changes and Contact
                        </h2>

                        <p className="text-justify">
                            E-Wakku may modify these Terms of Use when necessary to reflect
                            changes to the website, services, or applicable requirements.
                            Updated terms will be published on this page with a revised date.
                            Continued use of E-Wakku after changes are published indicates
                            acceptance of the updated terms. If you have questions,
                            copyright concerns, or other issues regarding these Terms of Use
                            or the content available on E-Wakku, please contact the E-Wakku
                            administration through the contact information provided on the
                            website.
                        </p>
                    </div>
                </div>
            </section>
        </main>
    );
}