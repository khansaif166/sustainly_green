"use client";

import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";

type MegaMenuProps = {
  open: boolean;
  onClose: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  verifiedCount?: number;
  categoryCount?: number;
};

const FEATURE_CARDS = [
  {
    title: "Smart Supplier Search",
    subtitle: "Filter by location, ESG & certifications",
    image: "/images/home/mega-smart-search.jpg",
    href: "/browse?type=vendor",
  },
  {
    title: "Top Verified Suppliers",
    subtitle: "GST, address & sustainability audited",
    image: "/images/home/mega-top-suppliers.jpg",
    href: "/browse?type=vendor&claim_status=CLAIMED",
  },
  {
    title: "Direct Samples & Quotes",
    subtitle: "Connect directly with manufacturers",
    image: "/images/home/mega-direct-quotes.jpg",
    href: "/buyer/rfq/new",
  },
];

const FEATURED_SELECTIONS = [
  { label: "Suppliers Near You (Map)", href: "/browse?type=vendor&view=map" },
  { label: "Eco-Verified Products", href: "/browse?badge=eco_verified" },
  { label: "Vendor Verification Standards", href: "/vvs" },
  { label: "ESG & Green Certifications", href: "/certification" },
  { label: "Browse All Categories", href: "/categories" },
];

export default function VerifiedSuppliersMegaMenu({
  open,
  onClose,
  onMouseEnter,
  onMouseLeave,
  verifiedCount = 500,
  categoryCount = 20,
}: MegaMenuProps) {
  if (!open) return null;

  return (
    <div
      className="sg-mega-backdrop"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      role="region"
      aria-label="Verified Suppliers Mega Menu"
    >
      <style>{`
        .sg-mega-backdrop {
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          z-index: 250;
          background: #ffffff;
          border-top: 1px solid #e5ece7;
          border-bottom: 1px solid #d5e5da;
          box-shadow: 0 24px 56px rgba(10, 38, 22, 0.14);
          padding: 22px 28px 26px;
          animation: sgMegaIn 180ms ease both;
        }
        @keyframes sgMegaIn {
          from { opacity: 0; transform: translateY(-6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .sg-mega-inner {
          max-width: 1320px;
          margin: 0 auto;
          display: grid;
          grid-template-columns: 270px minmax(0, 1fr) 240px;
          gap: 16px;
          align-items: stretch;
        }
        .sg-mega-summary {
          background: linear-gradient(155deg, #e7f8ee 0%, #d3f2e1 100%);
          border: 1px solid #bce8cf;
          border-radius: 16px;
          padding: 22px 20px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 16px;
        }
        .sg-mega-summary h3 {
          margin: 0;
          font-size: 21px;
          line-height: 1.2;
          font-weight: 800;
          color: #0b2d1b;
          letter-spacing: -0.02em;
        }
        .sg-mega-summary h3 .sg-v-mark {
          color: #0f8c3b;
        }
        .sg-mega-stats {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 8px;
          margin-top: 14px;
        }
        .sg-mega-stat strong {
          display: block;
          font-size: 17px;
          font-weight: 800;
          color: #0b3d24;
          line-height: 1.1;
        }
        .sg-mega-stat span {
          display: block;
          font-size: 11px;
          color: #365746;
          line-height: 1.3;
          margin-top: 3px;
        }
        .sg-mega-explore {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 10px 18px;
          border-radius: 999px;
          background: #0b3d24;
          color: #ffffff;
          font-size: 13px;
          font-weight: 700;
          text-decoration: none;
          width: fit-content;
          transition: background 160ms ease, transform 160ms ease;
        }
        .sg-mega-explore:hover {
          background: #0f8c3b;
          transform: translateY(-1px);
        }
        .sg-mega-cards {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 0;
          border-radius: 16px;
          overflow: hidden;
          border: 1px solid #d9e8de;
        }
        .sg-mega-card {
          position: relative;
          min-height: 230px;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          overflow: hidden;
          text-decoration: none;
          color: #ffffff;
          background: #0d2b1d;
        }
        .sg-mega-card + .sg-mega-card {
          border-left: 1px solid rgba(255, 255, 255, 0.22);
        }
        .sg-mega-card img {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 320ms ease;
        }
        .sg-mega-card:hover img {
          transform: scale(1.06);
        }
        .sg-mega-card-shade {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            180deg,
            rgba(7, 29, 18, 0.08) 25%,
            rgba(7, 29, 18, 0.78) 100%
          );
          z-index: 1;
        }
        .sg-mega-card-footer {
          position: relative;
          z-index: 2;
          padding: 16px;
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 10px;
        }
        .sg-mega-card-title {
          font-size: 15px;
          font-weight: 700;
          line-height: 1.25;
          color: #ffffff;
          margin: 0 0 3px;
        }
        .sg-mega-card-sub {
          font-size: 11.5px;
          color: rgba(255, 255, 255, 0.82);
          margin: 0;
          line-height: 1.3;
        }
        .sg-mega-arrow {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          background: #ffffff;
          color: #0b3d24;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: transform 180ms ease, background 180ms ease, color 180ms ease;
        }
        .sg-mega-card:hover .sg-mega-arrow {
          transform: translateX(3px);
          background: #1db954;
          color: #ffffff;
        }
        .sg-mega-side {
          background: #f6f9f7;
          border: 1px solid #e4ece6;
          border-radius: 16px;
          padding: 20px 18px;
          display: flex;
          flex-direction: column;
        }
        .sg-mega-side h4 {
          margin: 0 0 12px;
          font-size: 15px;
          font-weight: 800;
          color: #10241b;
        }
        .sg-mega-side-links {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .sg-mega-side-link {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 8px 10px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          color: #2f4a3c;
          text-decoration: none;
          transition: background 150ms ease, color 150ms ease;
        }
        .sg-mega-side-link:hover {
          background: #e7f6ed;
          color: #0b6e4f;
        }
        @media (max-width: 1080px) {
          .sg-mega-inner {
            grid-template-columns: 1fr;
          }
          .sg-mega-cards {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }
        @media (max-width: 720px) {
          .sg-mega-backdrop {
            display: none;
          }
        }
      `}</style>

      <div className="sg-mega-inner">
        {/* Left Highlight Column (Alibaba-inspired) */}
        <div className="sg-mega-summary">
          <div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 700, color: "#0f8c3b", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>
              <ShieldCheck size={14} /> Zero-Greenwashing Network
            </div>
            <h3>
              Your shortcut to{" "}
              <span className="sg-v-mark">Verified</span> suppliers
            </h3>
            <div className="sg-mega-stats">
              <div className="sg-mega-stat">
                <strong>{verifiedCount}+</strong>
                <span>Green suppliers</span>
              </div>
              <div className="sg-mega-stat">
                <strong>{categoryCount}+</strong>
                <span>Eco categories</span>
              </div>
              <div className="sg-mega-stat">
                <strong>100%</strong>
                <span>ESG focus</span>
              </div>
            </div>
          </div>

          <Link href="/browse?type=vendor" className="sg-mega-explore" onClick={onClose}>
            Explore now <ArrowRight size={14} />
          </Link>
        </div>

        {/* Center 3 Visual Cards */}
        <div className="sg-mega-cards">
          {FEATURE_CARDS.map((card) => (
            <Link
              key={card.title}
              href={card.href}
              className="sg-mega-card"
              onClick={onClose}
            >
              <img src={card.image} alt={card.title} />
              <div className="sg-mega-card-shade" />
              <div className="sg-mega-card-footer">
                <div>
                  <p className="sg-mega-card-title">{card.title}</p>
                  <p className="sg-mega-card-sub">{card.subtitle}</p>
                </div>
                <span className="sg-mega-arrow" aria-hidden="true">
                  <ArrowRight size={16} />
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* Right Featured Selections */}
        <div className="sg-mega-side">
          <h4>Other featured selections</h4>
          <div className="sg-mega-side-links">
            {FEATURED_SELECTIONS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="sg-mega-side-link"
                onClick={onClose}
              >
                <span>{item.label}</span>
                <ArrowRight size={13} />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
