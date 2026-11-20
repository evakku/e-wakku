import type { Metadata } from "next";

const pageTitle = "Privacy Policy";
const pageDescription =
  "Learn how E-Wakku respects your privacy. Read our transparent privacy policy regarding content browsing, digital downloads, and data security standards.";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: {
    canonical: "/privacy",
  },
  openGraph: {
    title: `${pageTitle} | E-Wakku`,
    description: pageDescription,
    url: "/privacy",
    type: "website",
    siteName: "E-Wakku",
  },
  twitter: {
    card: "summary_large_image",
    title: `${pageTitle} | E-Wakku`,
    description: pageDescription,
  },
};

export default function PrivacyPolicyPage() {
    return (
        <main className="min-h-screen bg-white">
            <section className="mx-auto max-w-4xl px-6 py-16 sm:px-8 lg:px-10">
                <h1 className="mb-4 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                    Privacy Policy
                </h1>

                <p className="mb-10 text-sm text-gray-500">
                    Last Updated: August 31, 2026
                </p>

                <div className="space-y-10 text-sm leading-7 text-gray-600 sm:text-base text-justify">
                    {/* 01 */}
                    <div>
                        <h2 className="mb-3 text-xl font-bold text-gray-900 sm:text-2xl text-left">
                            1. Information We Collect
                        </h2>

                        <p className="text-justify">
                            E-Wakku is a digital publication platform that allows users to
                            browse, view, and read novels and other published issues without
                            creating an account or logging in. We do not intentionally
                            collect personal information such as your name, phone number, or
                            email address simply for accessing or reading content. However,
                            limited technical information such as browser type, device
                            information, IP address, and website usage data may be collected
                            automatically by our hosting, security, or analytics services.
                        </p>
                    </div>

                    {/* 02 */}
                    <div>
                        <h2 className="mb-3 text-xl font-bold text-gray-900 sm:text-2xl text-left">
                            2. How We Use Information
                        </h2>

                        <p className="text-justify">
                            Any information collected through the website may be used to
                            maintain and improve E-Wakku, understand how visitors interact
                            with the website, identify technical problems, improve website
                            performance, and protect the platform from unauthorized or
                            harmful activity. Since users are not required to register or
                            log in, E-Wakku does not maintain regular user accounts or user
                            profiles for visitors who simply browse and read published
                            content.
                        </p>
                    </div>

                    {/* 03 */}
                    <div>
                        <h2 className="mb-3 text-xl font-bold text-gray-900 sm:text-2xl text-left">
                            3. Cookies and Third-Party Services
                        </h2>

                        <p className="text-justify">
                            E-Wakku may use cookies or similar technologies to support
                            website functionality, security, preferences, or analytics. The
                            website may also use third-party services such as hosting
                            providers, analytics tools, content delivery services, or
                            security services. These services may process limited technical
                            information according to their own privacy policies. E-Wakku is
                            not responsible for the privacy practices of external websites
                            linked from our platform.
                        </p>
                    </div>

                    {/* 04 */}
                    <div>
                        <h2 className="mb-3 text-xl font-bold text-gray-900 sm:text-2xl text-left">
                            4. Data Security and Retention
                        </h2>

                        <p className="text-justify">
                            We take reasonable measures to protect information associated
                            with the operation and security of E-Wakku. However, no online
                            service can guarantee complete security of information transmitted
                            or stored over the internet. Technical or usage information may
                            be retained for as long as reasonably necessary for website
                            operation, security, troubleshooting, analytics, or legal
                            requirements.
                        </p>
                    </div>

                    {/* 05 */}
                    <div>
                        <h2 className="mb-3 text-xl font-bold text-gray-900 sm:text-2xl text-left">
                            5. Changes and Contact
                        </h2>

                        <p className="text-justify">
                            This Privacy Policy may be updated from time to time to reflect
                            changes to the E-Wakku website, services, or applicable
                            requirements. Any changes will be published on this page with an
                            updated date. If you have questions, concerns, or requests
                            regarding this Privacy Policy, you may contact the E-Wakku
                            administration through the contact information provided on the
                            website. By using E-Wakku, you acknowledge that you have read and
                            understood this Privacy Policy.
                        </p>
                    </div>
                </div>
            </section>
        </main>
    );
}