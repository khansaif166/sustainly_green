import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import Header from "../components/Header";
import Footer from "../components/layouts/Footer";
import { getSiteUrl, SITE_NAME } from "@/lib/site";

const title = "Returns, Refunds & Exchanges Policy";
const description = `How returns, refunds and exchanges work for products bought on ${SITE_NAME}: 7-day returns, exchanges, return shipping, refund timelines and grievance contacts.`;
const canonical = `${getSiteUrl()}/return-policy`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical },
  openGraph: { type: "website", title, description, url: canonical },
  twitter: { card: "summary_large_image", title, description },
};

const SUPPORT_EMAIL = "sales@sustainlygreen.com";
const GRIEVANCE_EMAIL = "grow@sustainlygreen.com";
const PHONE_DISPLAY = "900 399 1874";
const PHONE_TEL = "+919003991874";

function Section({ id, title: heading, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="mt-8 scroll-mt-28 space-y-3">
      <h2 className="text-lg font-semibold">{heading}</h2>
      {children}
    </section>
  );
}

function Bullets({ items }: { items: ReactNode[] }) {
  return (
    <ul className="list-disc space-y-2 pl-6">
      {items.map((item, index) => <li key={index}>{item}</li>)}
    </ul>
  );
}

// Inline style, not Tailwind classes: globals.css has an unlayered
// `a { color: inherit; text-decoration: none }` that overrides utility classes,
// which made these links look like plain text.
const linkStyle = { color: "var(--color-ocean-blue)", textDecoration: "underline", textUnderlineOffset: 2, fontWeight: 600 } as const;

export default function ReturnPolicyPage() {
  return (
    <>
      <Header />
      <main className="bg-[var(--color-bg-soft)] px-4 py-16 app-page-surface">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-bg-white)] px-5 py-2.5 text-sm font-medium text-[var(--color-ocean-blue)] transition hover:bg-[var(--color-ocean-blue)] hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>

        <article className="mt-10 rounded-3xl border border-[var(--color-border)] bg-[var(--color-bg-white)] p-8 text-sm leading-relaxed text-[var(--color-text-primary)] shadow-[0_12px_40px_rgba(0,0,0,0.08)] md:p-10">
          <header className="mb-8 text-center">
            <h1 className="text-3xl font-semibold">Returns, Refunds &amp; Exchanges Policy</h1>
            <p className="mt-2 text-[var(--color-text-secondary)]">Effective Date: 1 December 2026</p>
          </header>

          <section id="introduction" className="scroll-mt-28 space-y-3">
            <h2 className="text-lg font-semibold">1. Introduction</h2>
            <p>At Sustainly Green, we aim to make sustainable purchasing transparent, reliable and convenient.</p>
            <p>Sustainly Green operates as a multi-vendor marketplace connecting buyers with independent sellers offering sustainable products and solutions.</p>
            <p>This policy explains the conditions under which customers can request returns, refunds and exchanges for eligible products purchased through Sustainly Green - Sales Support - in India.</p>
            <p>Because products are supplied and fulfilled by independent vendors, certain return arrangements, including return addresses and product-specific exceptions, may vary by seller. The relevant seller and applicable product-specific terms will be disclosed on the respective product listing.</p>
            <p>Nothing in this policy limits any consumer rights available under applicable Indian law.</p>
          </section>

          <Section id="responsibility" title="2. Who Is Responsible for Returns?">
            <p>Products listed on Sustainly Green are supplied by independent third-party vendors.</p>
            <p>The vendor identified on the relevant product listing and order confirmation is responsible for:</p>
            <Bullets items={[
              "Product quality, Product condition and conformity with the listing.",
              "Product packaging and dispatch.",
              "Receiving eligible returned products.",
              "Assessing return and exchange requests.",
              "Processing refunds and arranging exchanges.",
              "Providing applicable warranties and product support.",
            ]} />
            <p>Sustainly Green facilitates the marketplace, assists customers with return requests and coordinates communication between buyers and sellers.</p>
            <p>This operating arrangement does not exclude any statutory responsibilities that apply to Sustainly Green or its participating vendors.</p>
          </Section>

          <Section id="eligibility" title="3. Return Eligibility and Return Window">
            <p>Customers may request a return of eligible products within <strong>7 calendar days from the date of delivery</strong>.</p>
            <p>Returns are considered under the following circumstances:</p>
            <h3 className="pt-2 font-semibold">A. Non-defective products (change of mind)</h3>
            <p>Eligible products may be returned when:</p>
            <Bullets items={[
              "The product is unused or has only been opened or lightly handled for inspection.",
              "The product is in its original condition without material damage or signs of extended use.",
              "Original packaging, labels, accessories, manuals and other supplied components are included.",
              "The product has not been altered, modified or improperly handled.",
            ]} />
            <h3 className="pt-2 font-semibold">B. Defective, damaged or incorrect products</h3>
            <p>Customers may request an appropriate remedy when:</p>
            <Bullets items={[
              "The product arrives damaged or defective.",
              "The product received is different from the product ordered.",
              "The product is missing essential components or accessories.",
              "The product does not match the advertised description, specifications or agreed characteristics.",
              "The product is spurious or otherwise fails to meet applicable legal requirements.",
              "The product is delivered later than the stated delivery schedule, subject to applicable legal provisions.",
            ]} />
            <p>For these cases, customers should report the issue as soon as reasonably possible. Supporting photographs or videos may be requested to help investigate the issue.</p>
            <p>The ordinary 7-day change-of-mind window does not restrict statutory rights or remedies relating to defective, deficient, spurious, incorrect or misrepresented products.</p>
          </Section>

          <Section id="non-returnable" title="4. Products Not Eligible for Change-of-Mind Returns">
            <p>For hygiene, safety, quality and product-integrity reasons, certain products may not be eligible for non-defective returns.</p>
            <p>Examples include:</p>
            <Bullets items={[
              "Customised, personalised or made-to-order products.",
              "Perishable products and products with a short shelf life.",
              "Personal care and hygiene products with broken seals or opened protective packaging.",
              "Safety-related products where opening or use makes resale or reuse inappropriate.",
              "Digital products, software or downloadable products once activated or accessed, where applicable.",
              "Products specifically marked as non-returnable on their product pages before purchase.",
            ]} />
            <p>These exclusions apply only where permitted by applicable law.</p>
            <p>They do not remove a customer&apos;s right to seek an appropriate remedy for defective, damaged, incorrect, spurious or materially misrepresented products.</p>
          </Section>

          <Section id="exchanges" title="5. Exchange Policy">
            <p>Sustainly Green facilitates exchanges for eligible products.</p>
            <p>Customers may request an exchange within <strong>7 calendar days of delivery</strong>, subject to:</p>
            <Bullets items={[
              "The product meeting the applicable return-condition requirements.",
              "The requested replacement being available from the seller.",
              "The original product being returned as instructed by the seller.",
            ]} />
            <p>Where the replacement product has a different price, the applicable price difference will be communicated before the exchange is completed.</p>
            <p>If the requested replacement is unavailable, the seller will discuss an appropriate alternative remedy, including a refund where applicable.</p>
            <p>Exchanges for defective or incorrect products will be handled in accordance with applicable consumer rights.</p>
          </Section>

          <Section id="return-methods" title="6. Return Methods">
            <p>The standard return method is by mail or approved courier service.</p>
            <p>The return process is as follows:</p>
            <ol className="list-decimal space-y-2 pl-6">
              <li>The customer submits a return request to Sustainly Green.</li>
              <li>Sustainly Green coordinates with the relevant vendor.</li>
              <li>The vendor provides the return address and applicable shipping instructions.</li>
              <li>The customer returns the product using the approved method.</li>
              <li>The vendor receives and assesses the returned product.</li>
              <li>The customer is informed of the return approval and applicable refund or exchange outcome.</li>
            </ol>
            <p>Customers must not send products to Sustainly Green&apos;s registered or business address unless specifically instructed in writing.</p>
            <p>In-store and designated drop-off returns are available only where a particular vendor explicitly offers and confirms those facilities.</p>
          </Section>

          <Section id="return-shipping" title="7. Return Shipping Charges">
            <p>Return shipping costs depend on the reason for the return.</p>
            <p><strong>For non-defective returns:</strong></p>
            <p>Where a customer requests a return due to a change of mind or preference, the customer is responsible for the applicable return courier charges.</p>
            <p>The applicable shipping arrangement and any charge must be communicated before the return is dispatched.</p>
            <p><strong>For defective, damaged, incorrect or misrepresented products:</strong></p>
            <p>The relevant seller is responsible for reasonable return-shipping costs and must provide a prepaid return label or arrange an appropriate alternative.</p>
            <p>Customers will not be required to bear return-shipping costs for valid seller-fault cases where the seller is responsible under applicable law.</p>
          </Section>

          <Section id="restocking-fees" title="8. Restocking Fees">
            <p>Sustainly Green does not apply a standard restocking fee to approved returns under this policy.</p>
            <p>No arbitrary restocking deduction will be made from an approved refund.</p>
          </Section>

          <Section id="refunds" title="9. Refund Policy and Processing Time">
            <p>Approved refunds will be processed using the original payment method wherever technically possible and legally appropriate.</p>
            <p>The relevant seller is responsible for arranging the refund, with Sustainly Green assisting in coordinating the process.</p>
            <p><strong>Refund timeline:</strong></p>
            <Bullets items={[
              "The seller will assess an eligible returned product after receiving it.",
              "The customer will be informed of the return decision.",
              <>An approved refund will be initiated <strong>within 7 calendar days of approval</strong>.</>,
              "The time taken for the amount to appear in the customer's bank account or payment instrument may depend on the bank, card issuer or payment service provider.",
            ]} />
            <p>Refunds will not be restricted to store credits or vouchers where a monetary refund is required under applicable law.</p>
            <p>Where a payment was made directly to a vendor, the refund will be handled by that vendor through the appropriate original payment channel.</p>
          </Section>

          <Section id="how-to-request" title="10. How to Submit a Return or Exchange Request">
            <p>
              To request a return, refund or exchange, customers should contact Sustainly Green through the official
              customer support channel: <a style={linkStyle} href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> or{" "}
              <a style={linkStyle} href={`tel:${PHONE_TEL}`}>{PHONE_DISPLAY}</a>.
            </p>
            <p>Please provide:</p>
            <Bullets items={[
              "Order reference or transaction number.",
              "Product name.",
              "Name of the supplying vendor, where available.",
              "Reason for the return or exchange.",
              "Photographs or videos demonstrating the issue, where relevant.",
            ]} />
            <p>Sustainly Green will coordinate with the relevant vendor and communicate the next steps.</p>
            <p>Customers should retain their order confirmation and return-shipping proof until the matter is resolved.</p>
          </Section>

          <Section id="damaged-products" title="11. Damaged Products and Delivery Issues">
            <p>Customers are encouraged to inspect delivered products upon receipt.</p>
            <p>Visible damage, incorrect products or missing components should be reported promptly, preferably within 48 hours of delivery, to assist with investigation and documentation.</p>
            <p>This reporting recommendation does not remove or restrict statutory consumer rights where an issue is discovered later.</p>
          </Section>

          <Section id="cancellations" title="12. Cancellation Requests">
            <p>Order cancellation requests made before dispatch should be communicated to the relevant seller through Sustainly Green customer support.</p>
            <p>Once an order has been dispatched, the customer may need to follow the applicable return procedure.</p>
            <p>Any cancellation charges, where legally permissible, must be clearly disclosed and applied fairly and consistently with applicable law.</p>
          </Section>

          <Section id="vendor-specific" title="13. Vendor-Specific Return Conditions">
            <p>Certain products may have different return periods, warranty conditions or product-specific exclusions.</p>
            <p>Any such exception must be:</p>
            <Bullets items={[
              "Disclosed clearly on the relevant product page before purchase.",
              "Supported by the supplying vendor's actual return arrangements.",
              "Consistent with the applicable Google Merchant Center return policy.",
              "Consistent with applicable consumer protection requirements.",
            ]} />
            <p>Where a vendor offers more favourable return terms, the more favourable terms will apply.</p>
            <p>No vendor-specific exception may remove a customer&apos;s statutory rights.</p>
          </Section>

          <Section id="grievances" title="14. Customer Support and Grievance Redressal">
            <p>For return, refund, exchange or product-related complaints, customers may contact:</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[var(--color-border)] p-5">
                <p className="font-semibold">Marketplace Operator</p>
                <p className="mt-1">Sustainly Ecohub India Pvt Ltd (Sustainly Green)</p>
                <dl className="mt-3 space-y-1.5">
                  <div><dt className="inline font-medium">Website: </dt><dd className="inline"><a style={linkStyle} href="https://www.sustainlygreen.com">www.sustainlygreen.com</a></dd></div>
                  <div><dt className="inline font-medium">Customer Support Email: </dt><dd className="inline"><a style={linkStyle} href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a></dd></div>
                  <div><dt className="inline font-medium">Customer Support Phone: </dt><dd className="inline"><a style={linkStyle} href={`tel:${PHONE_TEL}`}>{PHONE_DISPLAY}</a></dd></div>
                </dl>
              </div>
              <div className="rounded-2xl border border-[var(--color-border)] p-5">
                <p className="font-semibold">Grievance Officer</p>
                <p className="mt-1">IRSHAD AHMED</p>
                <dl className="mt-3 space-y-1.5">
                  <div><dt className="inline font-medium">Email: </dt><dd className="inline"><a style={linkStyle} href={`mailto:${GRIEVANCE_EMAIL}`}>{GRIEVANCE_EMAIL}</a></dd></div>
                  <div><dt className="inline font-medium">Contact Number: </dt><dd className="inline"><a style={linkStyle} href={`tel:${PHONE_TEL}`}>{PHONE_DISPLAY}</a></dd></div>
                  <div><dt className="inline font-medium">Address: </dt><dd className="inline">9/161, Perumalpet, Vaniyambadi, Tamil Nadu 635751, India</dd></div>
                </dl>
              </div>
            </div>
            <p>Sustainly Green will acknowledge consumer grievances within 48 hours and endeavour to resolve them within one month of receipt, in accordance with applicable Indian requirements.</p>
          </Section>

          <Section id="legal-compliance" title="15. Legal Compliance">
            <p>This policy is intended to operate in accordance with the Consumer Protection Act, 2019, the Consumer Protection (E-Commerce) Rules, 2020, as amended, and other applicable Indian laws and regulations.</p>
            <p>Nothing in this policy is intended to limit any consumer right or statutory remedy available under applicable law.</p>
          </Section>

          <Section id="policy-updates" title="16. Policy Updates">
            <p>Sustainly Green may revise this policy from time to time to reflect changes in operational processes, vendor arrangements or applicable legal requirements.</p>
            <p>The latest version will be published on this page.</p>
          </Section>

          <p className="mt-10 text-center font-semibold text-[var(--color-text-secondary)]">Sustainly Green – The Hub of Sustainability!</p>
        </article>
      </main>
      <Footer />
    </>
  );
}
