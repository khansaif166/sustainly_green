"use client";

import type { KeyboardEvent, ReactNode } from "react";
import { Building2, Check, CircleCheck, Clock3, LoaderCircle, MapPin, ShoppingBag, Sparkles } from "lucide-react";
import { Toaster } from "sonner";
import styles from "./vendorProfile.module.css";

const views = [
  { id: "basic", label: "Basic Profile", description: "Company details and verification", icon: Building2 },
  { id: "rich", label: "Rich Profile", description: "Enhanced content, media and ads", icon: Sparkles },
] as const;

export type ProfileView = (typeof views)[number]["id"];
type Company = {
  companyName: string;
  primaryCategory: string;
  logoUrl: string;
  approved: boolean;
  city: string;
  state: string;
  country?: string;
  updatedAt?: string;
};

export function ProfileToaster({ id }: { id: string }) {
  return (
    <Toaster
      id={id}
      position="top-right"
      className={styles.toastStack}
      offset={{ top: "var(--vendor-toast-top, 24px)", right: 24 }}
      mobileOffset={{ top: 64, left: 12, right: 12 }}
      duration={4500}
      closeButton
      icons={{ success: <Check size={20} aria-hidden="true" /> }}
      toastOptions={{
        unstyled: true,
        closeButtonAriaLabel: "Dismiss notification",
        classNames: {
          toast: styles.toast,
          icon: styles.toastIcon,
          title: styles.toastTitle,
          description: styles.toastDescription,
          closeButton: styles.toastClose,
        },
      }}
    />
  );
}

export function ProfileHeader({ vendor, actions }: { vendor: Company; actions?: ReactNode }) {
  const location = [vendor.city, vendor.state, vendor.country].filter(Boolean).join(", ");
  return (
    <header className={styles.hero}>
      <div className={styles.identity}>
        <div className={styles.logo} aria-hidden="true">
          {vendor.logoUrl
            // eslint-disable-next-line @next/next/no-img-element -- vendor logos may come from external sites.
            ? <img src={vendor.logoUrl} alt="" />
            : <Building2 size={28} />}
        </div>
        <div className={styles.company}>
          <div className={styles.companyTitle}>
            <h1>{vendor.companyName || "Vendor profile"}</h1>
            <span className={styles.status} data-approved={vendor.approved}>
              {vendor.approved ? <CircleCheck size={14} aria-hidden="true" /> : <Clock3 size={14} aria-hidden="true" />}
              {vendor.approved ? "Approved" : "Pending verification"}
            </span>
          </div>
          {(location || vendor.primaryCategory || vendor.updatedAt) && (
            <div className={styles.metadata}>
              {location && <span><MapPin size={15} aria-hidden="true" />{location}</span>}
              {vendor.primaryCategory && <span><ShoppingBag size={15} aria-hidden="true" />{vendor.primaryCategory}</span>}
              {vendor.updatedAt && (
                <span>
                  <Clock3 size={15} aria-hidden="true" />
                  <time dateTime={vendor.updatedAt}>Updated {new Date(vendor.updatedAt).toLocaleDateString(undefined, { dateStyle: "medium" })}</time>
                </span>
              )}
            </div>
          )}
        </div>
      </div>
      {actions}
    </header>
  );
}

export function ProfileTabs({ selected, onSelect }: { selected: ProfileView; onSelect: (view: ProfileView) => void }) {
  function navigateTabs(event: KeyboardEvent<HTMLButtonElement>, current: ProfileView) {
    let next: ProfileView;
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowRight": next = current === "basic" ? "rich" : "basic"; break;
      case "Home": next = "basic"; break;
      case "End": next = "rich"; break;
      default: return;
    }
    event.preventDefault();
    onSelect(next);
    document.getElementById(`vendor-tab-${next}`)?.focus();
  }

  return (
    <div className={styles.tabs} role="tablist" aria-label="Vendor profiles">
      {views.map(({ id, label, description, icon: Icon }) => (
        <button key={id} type="button" role="tab" id={`vendor-tab-${id}`} aria-controls={`vendor-panel-${id}`}
          aria-selected={selected === id} aria-label={label} aria-describedby={`vendor-description-${id}`}
          tabIndex={selected === id ? 0 : -1} onClick={() => onSelect(id)} onKeyDown={event => navigateTabs(event, id)}>
          <span className={styles.tabIcon}><Icon size={20} aria-hidden="true" /></span>
          <span><strong>{label}</strong><small id={`vendor-description-${id}`}>{description}</small></span>
        </button>
      ))}
    </div>
  );
}

export function ProfilePanel({ view, selected, children }: { view: ProfileView; selected: ProfileView; children: ReactNode }) {
  return (
    <section role="tabpanel" id={`vendor-panel-${view}`} aria-labelledby={`vendor-tab-${view}`}
      tabIndex={0} className={styles.panel} hidden={view !== selected}>
      {children}
    </section>
  );
}

export function ProfileLoading({ actions }: { actions?: ReactNode }) {
  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.identity}>
          <span className={styles.logo} aria-hidden="true"><LoaderCircle size={24} className={styles.loadingSpinner} /></span>
          <div className={styles.company}>
            <p className={styles.loadingTitle} role="status">Loading vendor profile…</p>
            <span className={`${styles.skeleton} ${styles.loadingMetadata}`} aria-hidden="true" />
          </div>
        </div>
        {actions}
      </header>

      <div className={styles.panel} aria-hidden="true">
        <div className={styles.tabs}>
          {views.map(({ id }) => (
            <div key={id} className={styles.loadingTab}>
              <span className={`${styles.skeleton} ${styles.tabIcon}`} />
              <div className={styles.loadingLines}><span className={styles.skeleton} /><span className={styles.skeleton} /></div>
            </div>
          ))}
        </div>
        <div className={styles.toolbar}>
          <span className={`${styles.skeleton} ${styles.loadingHeading}`} />
          <span className={`${styles.skeleton} ${styles.loadingAction}`} />
        </div>
        <div className={styles.columns}>
          {[{ id: "details", fields: 9, layout: styles.details }, { id: "checklist", fields: 4, layout: styles.loadingList }]
            .map(({ id, fields, layout }) => (
              <div className={styles.card} key={id}>
                <div className={styles.loadingCardHeading}>
                  <span className={`${styles.skeleton} ${styles.sectionIcon}`} />
                  <span className={`${styles.skeleton} ${styles.loadingHeading}`} />
                </div>
                <div className={layout}>
                  {Array.from({ length: fields }, (_, index) => (
                    <div key={index} className={styles.loadingLines}><span className={styles.skeleton} /><span className={styles.skeleton} /></div>
                  ))}
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
