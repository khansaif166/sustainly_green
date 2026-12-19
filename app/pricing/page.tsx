import type { Metadata } from "next";
import { getSiteUrl, SITE_NAME } from "@/lib/site";
import { fetchPricingConfig } from "@/lib/pricingServer";
import PricingClient from "./PricingClient";

export const revalidate = 60;

const title = "Pricing | Business Discovery & Sustainable Marketplace Plans";
const description =
  "Explore affordable Sustainly Green membership plans for business discovery, unlimited product listings, B2B enquiries, supplier visibility, advertising and sustainability verification.";
const canonical = `${getSiteUrl()}/pricing`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical },
  openGraph: {
    type: "website",
    title: `${SITE_NAME} ${title}`,
    description:
      "Unlimited standard product listings, zero transaction commission, B2B buyer enquiries, local discovery and transparent pricing in INR.",
    url: canonical,
    siteName: SITE_NAME,
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} ${title}`,
    description,
  },
};

export default async function PricingPage() {
  const { config } = await fetchPricingConfig();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE_NAME,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url: canonical,
    description:
      "Business Discovery, Sustainable Sourcing and Digital Growth Platform in India.",
    offers: config.plans.map((p) => {
      const numeric = p.annualPrice.replace(/[^0-9]/g, "");
      return {
        "@type": "Offer",
        name: `${p.name} Plan`,
        price: numeric || "0",
        priceCurrency: "INR",
        description: p.audience,
      };
    }),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <PricingClient initialConfig={config} />
    </>
  );
}
