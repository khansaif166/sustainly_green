"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Megaphone, CheckCircle, XCircle, Trash2, Search, Eye, MousePointerClick, Percent, Pause, Play, ChevronLeft, ChevronRight, ShoppingBag, Loader2, ArrowUp, ArrowDown, Pencil, Plus, Image as ImageIcon, ExternalLink } from "lucide-react";
import { Toaster, toast } from "sonner";
import { getStoredSession } from "@/lib/supabaseAuth";
import { uploadFileToSupabaseStorage } from "@/lib/storage";
import {
  SLOT_LABELS,
  type SponsoredBanner,
  type SponsoredBannerSlot,
} from "@/lib/sponsoredBanners";

type Ad = {
  id: string;
  title: string;
  vendorId: string;
  images?: string[];
  isAd: boolean;
  adStatus: "PENDING" | "APPROVED" | "REJECTED";
  adActive?: boolean;
  impressions?: number;
  clicks?: number;
  budget?: number;
};

const STATUS_META: Record<string, { bg: string; color: string; dot: string; label: string }> = {
  APPROVED: { bg: "#f0fdf4", color: "#15803d", dot: "#22c55e", label: "Approved" },
  PENDING:  { bg: "#fefce8", color: "#92400e", dot: "#f59e0b", label: "Pending"  },
  REJECTED: { bg: "#fef2f2", color: "#991b1b", dot: "#ef4444", label: "Rejected" },
};

export default function AdminAdsPage() {
  const [ads,           setAds]           = useState<Ad[]>([]);
  const [loading,       setLoading]       = useState(true);
  const [search,        setSearch]        = useState("");
  const [status,        setStatus]        = useState<"ALL"|"PENDING"|"APPROVED"|"REJECTED">("ALL");
  const [page,          setPage]          = useState(1);
  const [currentBanner, setCurrentBanner] = useState<any>(null);
  const [loadingBanner, setLoadingBanner] = useState(true);
  const [bannerUrl,     setBannerUrl]     = useState("");
  const [bannerImage,   setBannerImage]   = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState("");
  const [bannerSavePhase, setBannerSavePhase] = useState<"idle" | "uploading" | "saving">("idle");
  const bannerSaveInFlight = useRef(false);
  const savingBanner = bannerSavePhase !== "idle";
  const bannerBusy = loadingBanner || savingBanner;

  // Multi-banner Sponsored Ad Manager state
  const [sponsoredBanners, setSponsoredBanners] = useState<SponsoredBanner[]>([]);
  const [loadingSponsored, setLoadingSponsored] = useState(true);
  const [savingSponsored, setSavingSponsored] = useState(false);
  const [editingBannerId, setEditingBannerId] = useState<string | null>(null);
  const [sbTitle, setSbTitle] = useState("");
  const [sbSubtitle, setSbSubtitle] = useState("");
  const [sbCtaText, setSbCtaText] = useState("Explore Offer");
  const [sbLinkUrl, setSbLinkUrl] = useState("/browse");
  const [sbSlot, setSbSlot] = useState<SponsoredBannerSlot>("both");
  const [sbImageUrl, setSbImageUrl] = useState("");
  const [sbImageFile, setSbImageFile] = useState<File | null>(null);
  const [sbImagePreview, setSbImagePreview] = useState("");
  const [sbActive, setSbActive] = useState(true);
  const PAGE_SIZE = 6;

  function getAuthHeaders() {
    const session = getStoredSession();
    if (!session) throw new Error("Please sign in again.");
    return { Authorization: `Bearer ${session.accessToken}`, "Content-Type": "application/json" };
  }

  useEffect(() => { loadAds(); }, []);

  useEffect(() => {
    async function loadBanner() {
      try {
        const res = await fetch("/api/admin/ads/banner", { headers: { Authorization: getAuthHeaders().Authorization } });
        const payload = await res.json();
        if (!res.ok) throw new Error(payload?.error?.message || "Unable to load banner.");
        if (payload.banner) { setCurrentBanner(payload.banner); setBannerUrl(payload.banner.imageUrl || ""); setBannerPreview(payload.banner.imageUrl || ""); }
      } catch (e) { console.error(e); } finally { setLoadingBanner(false); }
    }
    loadBanner();
  }, []);

  useEffect(() => {
    async function loadSponsored() {
      try {
        const res = await fetch("/api/admin/ads/sponsored", {
          headers: { Authorization: getAuthHeaders().Authorization },
        });
        const payload = await res.json();
        if (res.ok && Array.isArray(payload.banners)) {
          setSponsoredBanners(payload.banners);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingSponsored(false);
      }
    }
    loadSponsored();
  }, []);

  function resetSponsoredForm() {
    setEditingBannerId(null);
    setSbTitle("");
    setSbSubtitle("");
    setSbCtaText("Explore Offer");
    setSbLinkUrl("/browse");
    setSbSlot("both");
    setSbImageUrl("");
    setSbImageFile(null);
    setSbImagePreview("");
    setSbActive(true);
  }

  function startEditSponsored(b: SponsoredBanner) {
    setEditingBannerId(b.id);
    setSbTitle(b.title);
    setSbSubtitle(b.subtitle);
    setSbCtaText(b.ctaText || "Explore Offer");
    setSbLinkUrl(b.linkUrl || "/browse");
    setSbSlot(b.slot);
    setSbImageUrl(b.imageUrl);
    setSbImageFile(null);
    setSbImagePreview(b.imageUrl);
    setSbActive(b.active);
  }

  async function persistSponsoredList(nextList: SponsoredBanner[], successMsg: string) {
    setSavingSponsored(true);
    try {
      const authHeaders = getAuthHeaders();
      const res = await fetch("/api/admin/ads/sponsored", {
        method: "PUT",
        headers: authHeaders,
        body: JSON.stringify({ banners: nextList }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok || payload?.ok !== true) {
        throw new Error(payload?.error?.message || "Unable to save sponsored banners.");
      }
      setSponsoredBanners(payload.banners || nextList);
      toast.success(successMsg);
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save sponsored banners.");
      return false;
    } finally {
      setSavingSponsored(false);
    }
  }

  async function handleSaveSponsoredBanner() {
    if (savingSponsored) return;
    if (!sbImageFile && !sbImageUrl.trim()) {
      toast.error("Please upload a banner image or paste an image URL.");
      return;
    }
    setSavingSponsored(true);
    try {
      const authHeaders = getAuthHeaders();
      const uploaded = sbImageFile
        ? await uploadFileToSupabaseStorage(sbImageFile, {
            bucket: "marketplace",
            folder: "banners",
            accessToken: authHeaders.Authorization.replace(/^Bearer\s+/i, ""),
          })
        : null;
      const finalImageUrl = uploaded?.url || sbImageUrl.trim();
      const entry: SponsoredBanner = {
        id: editingBannerId || `sbanner-${Date.now()}`,
        title: sbTitle.trim() || "Featured Sustainable Partner",
        subtitle:
          sbSubtitle.trim() ||
          "Discover eco-certified solutions tailored for high-impact B2B procurement.",
        ctaText: sbCtaText.trim() || "Explore Offer",
        linkUrl: sbLinkUrl.trim() || "/browse",
        slot: sbSlot,
        imageUrl: finalImageUrl,
        active: sbActive,
      };
      const nextList = editingBannerId
        ? sponsoredBanners.map((b) => (b.id === editingBannerId ? entry : b))
        : [...sponsoredBanners, entry];

      const ok = await persistSponsoredList(
        nextList,
        editingBannerId ? "Sponsored banner updated." : "Sponsored banner added to carousel.",
      );
      if (ok) resetSponsoredForm();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to upload banner image.");
      setSavingSponsored(false);
    }
  }

  async function moveSponsoredBanner(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= sponsoredBanners.length || savingSponsored) return;
    const next = [...sponsoredBanners];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    await persistSponsoredList(next, "Banner order updated.");
  }

  async function toggleSponsoredBanner(id: string) {
    if (savingSponsored) return;
    const next = sponsoredBanners.map((b) =>
      b.id === id ? { ...b, active: !b.active } : b,
    );
    await persistSponsoredList(next, "Banner status updated.");
  }

  async function deleteSponsoredBanner(id: string) {
    if (savingSponsored) return;
    if (!confirm("Delete this sponsored banner?")) return;
    const next = sponsoredBanners.filter((b) => b.id !== id);
    const ok = await persistSponsoredList(next, "Sponsored banner removed.");
    if (ok && editingBannerId === id) resetSponsoredForm();
  }

  async function loadAds() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/ads", { headers: { Authorization: getAuthHeaders().Authorization } });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload?.error?.message || "Unable to load ads.");
      setAds(payload.ads || []);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  }

  async function uploadBanner() {
    if (bannerSaveInFlight.current || loadingBanner) return;
    if (!bannerUrl.trim() && !bannerImage) {
      toast.error("Add a banner image.");
      return;
    }

    bannerSaveInFlight.current = true;
    setBannerSavePhase(bannerImage ? "uploading" : "saving");
    try {
      const authHeaders = getAuthHeaders();
      const uploaded = bannerImage
        ? await uploadFileToSupabaseStorage(bannerImage, { bucket: "marketplace", folder: "banners", accessToken: authHeaders.Authorization.replace(/^Bearer\s+/i, "") })
        : null;
      const finalUrl = uploaded?.url || bannerUrl.trim();
      const linkUrl = currentBanner?.linkUrl || "/browse";
      setBannerSavePhase("saving");
      const res = await fetch("/api/admin/ads/banner", { method: "PUT", headers: authHeaders, body: JSON.stringify({ imageUrl: finalUrl, linkUrl, active: true }) });
      const payload = await res.json().catch(() => null);
      if (!res.ok || payload?.ok !== true) {
        throw new Error(payload?.error?.message || "Unable to update banner. Please try again.");
      }
      setCurrentBanner({ imageUrl: finalUrl, linkUrl, active: true });
      setBannerUrl(finalUrl); setBannerImage(null); setBannerPreview(finalUrl);
      toast.success("Banner updated successfully.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update banner. Please try again.");
    } finally {
      bannerSaveInFlight.current = false;
      setBannerSavePhase("idle");
    }
  }

  async function toggleBanner() {
    if (!currentBanner) return;
    const res = await fetch("/api/admin/ads/banner", { method: "PATCH", headers: getAuthHeaders(), body: JSON.stringify({ active: !currentBanner.active }) });
    if (!res.ok) return;
    setCurrentBanner((prev: any) => ({ ...prev, active: !prev.active }));
  }

  async function deleteBanner() {
    if (!confirm("Delete banner permanently?")) return;
    const res = await fetch("/api/admin/ads/banner", { method: "DELETE", headers: { Authorization: getAuthHeaders().Authorization } });
    if (!res.ok) return;
    setCurrentBanner(null); setBannerUrl(""); setBannerPreview("");
  }

  async function updateStatus(id: string, newStatus: Ad["adStatus"]) {
    const res = await fetch(`/api/admin/ads/${id}`, { method: "PATCH", headers: getAuthHeaders(), body: JSON.stringify({ adStatus: newStatus }) });
    if (!res.ok) return;
    setAds(prev => prev.map(a => a.id === id ? { ...a, adStatus: newStatus, adActive: newStatus === "APPROVED" } : a));
  }

  async function toggleActive(id: string, current: boolean) {
    const res = await fetch(`/api/admin/ads/${id}`, { method: "PATCH", headers: getAuthHeaders(), body: JSON.stringify({ adActive: !current }) });
    if (!res.ok) return;
    setAds(prev => prev.map(a => a.id === id ? { ...a, adActive: !current } : a));
  }

  async function deleteAd(id: string) {
    if (!confirm("Delete this ad permanently?")) return;
    const res = await fetch(`/api/admin/ads/${id}`, { method: "PATCH", headers: getAuthHeaders(), body: JSON.stringify({ remove: true }) });
    if (!res.ok) return;
    setAds(prev => prev.filter(a => a.id !== id));
  }

  const totalAds        = ads.length;
  const activeAds       = ads.filter(a => a.adActive && a.adStatus === "APPROVED").length;
  const pendingAds      = ads.filter(a => a.adStatus === "PENDING").length;
  const totalClicks     = ads.reduce((s, a) => s + (a.clicks || 0), 0);
  const totalImpressions = ads.reduce((s, a) => s + (a.impressions || 0), 0);

  const filtered   = useMemo(() => ads.filter(a => {
    const matchSearch = a.title?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = status === "ALL" || a.adStatus === status;
    return matchSearch && matchStatus;
  }), [ads, search, status]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  if (loading) return (
    <div style={{ minHeight: "60vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: 30, height: 30, border: "4px solid #dcfce7", borderTopColor: "#16a34a", borderRadius: "50%", animation: "spin .7s linear infinite" }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  return (
    <>
      <Toaster position="top-right" richColors closeButton duration={4000} />
      <style>{`
        .aad-page{display:flex;flex-direction:column;gap:18px;padding-bottom:40px}
        .aad-hero{background:linear-gradient(135deg,#0a1a10 0%,#0f2318 60%,#0c1e13 100%);border-radius:22px;padding:22px 26px;position:relative;overflow:hidden}
        .aad-hero::before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse 380px 230px at 90% 50%,rgba(22,163,74,.18) 0%,transparent 65%);pointer-events:none}
        .aad-hero-inner{position:relative;z-index:1;display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap}
        .aad-hero-title{font-size:21px;font-weight:900;color:#fff;margin:0 0 3px;letter-spacing:-.025em}
        .aad-hero-sub{font-size:13px;color:rgba(255,255,255,.38);margin:0}
        .aad-hero-stats{display:flex;gap:20px}
        .aad-hero-stat{text-align:right}
        .aad-hero-stat-val{font-size:22px;font-weight:900;color:#4ade80;letter-spacing:-.03em;line-height:1;margin:0}
        .aad-hero-stat-label{font-size:10.5px;color:rgba(255,255,255,.3);margin:3px 0 0;font-weight:600;text-transform:uppercase;letter-spacing:.05em}

        .aad-kpis{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px}
        .aad-kpi{background:#fff;border:1px solid rgba(0,0,0,.07);border-radius:16px;padding:14px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px;box-shadow:0 2px 6px rgba(0,0,0,.04)}
        .aad-kpi-icon{width:36px;height:36px;border-radius:10px;background:#f0fdf4;display:flex;align-items:center;justify-content:center;flex-shrink:0}
        .aad-kpi-val{font-size:20px;font-weight:900;color:#111;margin:0;line-height:1}
        .aad-kpi-label{font-size:11px;color:#6b7280;margin:2px 0 0;font-weight:600}

        .aad-bar{background:#fff;border:1px solid rgba(0,0,0,.07);border-radius:18px;padding:14px 16px;display:flex;gap:12px;flex-wrap:wrap;align-items:center}
        .aad-search{position:relative;flex:1;min-width:200px}
        .aad-search-icon{position:absolute;left:11px;top:50%;transform:translateY(-50%);pointer-events:none}
        .aad-search input{width:100%;padding:9px 12px 9px 34px;border:1.5px solid rgba(0,0,0,.1);border-radius:12px;font-size:13px;outline:none;font-family:inherit;background:#fff;box-sizing:border-box;color:#111;transition:border .15s}
        .aad-search input:focus{border-color:#16a34a}
        .aad-select{padding:9px 13px;border:1.5px solid rgba(0,0,0,.1);border-radius:12px;font-size:13px;outline:none;font-family:inherit;background:#fff;appearance:none;cursor:pointer;color:#111}
        .aad-select:focus{border-color:#16a34a}

        .aad-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px}
        .aad-card{background:#fff;border:1px solid rgba(0,0,0,.07);border-radius:20px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.04);display:flex;flex-direction:column}
        .aad-card-img{width:100%;height:160px;object-fit:cover;display:block;background:#f0fdf4}
        .aad-card-img-ph{width:100%;height:160px;background:#f0fdf4;display:flex;align-items:center;justify-content:center}
        .aad-card-body{padding:14px 16px;flex:1;display:flex;flex-direction:column;gap:6px}
        .aad-card-title{font-size:13.5px;font-weight:800;color:#111;margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .aad-badge{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;padding:3px 9px;border-radius:50px}
        .aad-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:4px}
        .aad-stat{background:#f8faf9;border:1px solid rgba(0,0,0,.05);border-radius:10px;padding:7px 9px;display:flex;flex-direction:column;gap:2px;min-width:0}
        .aad-stat-label{display:inline-flex;align-items:center;gap:4px;font-size:10.5px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:.04em;white-space:nowrap}
        .aad-stat-val{font-size:16px;font-weight:800;color:#111;font-variant-numeric:tabular-nums;line-height:1.2}
        .aad-budget{font-size:12px;color:#6b7280;margin:2px 0 0}
        .aad-budget b{color:#111}
        .aad-card-foot{padding:10px 12px;border-top:1px solid #f3f4f6;display:flex;gap:7px;flex-wrap:wrap}
        .aad-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:6px 12px;border-radius:50px;font-size:11.5px;font-weight:700;cursor:pointer;font-family:inherit;transition:all .15s;border:none}
        .aad-btn-run{background:#f0fdf4;color:#15803d}
        .aad-btn-paused{background:#f3f4f6;color:#6b7280;border:1.5px solid rgba(0,0,0,.08)}
        .aad-btn-approve{background:#16a34a;color:#fff;box-shadow:0 2px 6px rgba(22,163,74,.2)}
        .aad-btn-reject{background:#fef2f2;color:#dc2626}
        .aad-btn-del{width:30px;height:30px;padding:0;border-radius:50%;background:#fef2f2;color:#dc2626;border:1.5px solid rgba(220,38,38,.12)}
        .aad-btn-del:hover{background:#fee2e2}

        .aad-pagination{display:flex;align-items:center;justify-content:space-between;padding:14px 0}
        .aad-page-btn{width:32px;height:32px;border-radius:10px;border:1.5px solid rgba(0,0,0,.1);background:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:all .15s}
        .aad-page-btn:disabled{opacity:.4;cursor:not-allowed}
        .aad-page-btn:not(:disabled):hover{background:#f0fdf4;border-color:#16a34a}

        .aad-banner-card{background:#fff;border:1px solid rgba(0,0,0,.07);border-radius:20px;padding:20px;box-shadow:0 2px 8px rgba(0,0,0,.04);display:flex;flex-direction:column;gap:16px}
        .aad-banner-title{font-size:16px;font-weight:800;color:#111;margin:0}
        .aad-banner-sub{font-size:13px;color:#6b7280;margin:3px 0 0}
        .aad-banner-status-row{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px}
        .aad-banner-btns{display:flex;gap:10px;flex-wrap:wrap}
        .aad-banner-toggle{padding:9px 18px;border-radius:50px;font-size:13px;font-weight:700;background:#111;color:#fff;border:none;cursor:pointer;font-family:inherit;transition:all .15s}
        .aad-banner-toggle:hover{background:#374151}
        .aad-banner-del{padding:9px 18px;border-radius:50px;font-size:13px;font-weight:700;background:#dc2626;color:#fff;border:none;cursor:pointer;font-family:inherit}
        .aad-banner-img{width:100%;height:auto;max-height:260px;object-fit:contain;object-position:center;background:#e9f3ec;border-radius:14px;border:1px solid rgba(0,0,0,.07);display:block}
        .aad-banner-ph{height:120px;background:#f0fdf4;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:13px;color:#9ca3af}
        .aad-banner-label{font-size:12px;font-weight:700;color:#374151;text-transform:uppercase;letter-spacing:.04em;margin-bottom:6px}
        .aad-banner-input{width:100%;padding:10px 14px;border:1.5px solid rgba(0,0,0,.1);border-radius:12px;font-size:13px;outline:none;font-family:inherit;background:#fff;box-sizing:border-box;color:#111;transition:border .15s}
        .aad-banner-input:focus{border-color:#16a34a}
        .aad-upload-zone{display:flex;flex-direction:column;align-items:center;justify-content:center;border:2px dashed rgba(0,0,0,.1);border-radius:12px;padding:20px;cursor:pointer;transition:all .15s;font-size:13px;color:#9ca3af;text-align:center}
        .aad-upload-zone:hover{border-color:#16a34a;background:#f0fdf4;color:#16a34a}
        .aad-banner-save{display:inline-flex;align-items:center;gap:8px;padding:10px 22px;border-radius:50px;font-size:13px;font-weight:700;background:#16a34a;color:#fff;border:none;cursor:pointer;font-family:inherit;box-shadow:0 2px 8px rgba(22,163,74,.2)}
        .aad-banner-card button:disabled,.aad-banner-input:disabled,.aad-upload-zone[aria-disabled="true"]{opacity:.6;cursor:not-allowed}
        .aad-upload-zone[aria-disabled="true"]{pointer-events:none}
        .aad-banner-spinner{flex-shrink:0;animation:aad-banner-spin .8s linear infinite}
        @keyframes aad-banner-spin{to{transform:rotate(360deg)}}
        .aad-active-badge{display:inline-block;padding:3px 10px;border-radius:50px;font-size:11.5px;font-weight:700;background:#f0fdf4;color:#15803d}
        .aad-stopped-badge{display:inline-block;padding:3px 10px;border-radius:50px;font-size:11.5px;font-weight:700;background:#f3f4f6;color:#6b7280}
        .aad-empty{background:#fff;border:1px solid rgba(0,0,0,.07);border-radius:16px;padding:32px;text-align:center;font-size:13.5px;color:#9ca3af}
      `}</style>

      <div className="aad-page">

        {/* Hero */}
        <div className="aad-hero">
          <div className="aad-hero-inner">
            <div>
              <h1 className="aad-hero-title">Ads Management</h1>
              <p className="aad-hero-sub">Approve, monitor and control promoted product ads</p>
            </div>
            <div className="aad-hero-stats">
              <div className="aad-hero-stat">
                <p className="aad-hero-stat-val">{totalAds}</p>
                <p className="aad-hero-stat-label">Total</p>
              </div>
              <div className="aad-hero-stat">
                <p className="aad-hero-stat-val" style={{ color: "#fbbf24" }}>{pendingAds}</p>
                <p className="aad-hero-stat-label">Pending</p>
              </div>
              <div className="aad-hero-stat">
                <p className="aad-hero-stat-val">{activeAds}</p>
                <p className="aad-hero-stat-label">Active</p>
              </div>
            </div>
          </div>
        </div>

        {/* KPIs */}
        <div className="aad-kpis">
          <div className="aad-kpi">
            <div><p className="aad-kpi-val">{totalAds}</p><p className="aad-kpi-label">Total Ads</p></div>
            <div className="aad-kpi-icon"><Megaphone size={16} color="#16a34a" /></div>
          </div>
          <div className="aad-kpi">
            <div><p className="aad-kpi-val">{activeAds}</p><p className="aad-kpi-label">Active Ads</p></div>
            <div className="aad-kpi-icon" style={{ background: "#fefce8" }}><CheckCircle size={16} color="#ca8a04" /></div>
          </div>
          <div className="aad-kpi">
            <div><p className="aad-kpi-val">{totalImpressions.toLocaleString()}</p><p className="aad-kpi-label">Impressions</p></div>
            <div className="aad-kpi-icon" style={{ background: "#eff6ff" }}><Eye size={16} color="#3b82f6" /></div>
          </div>
          <div className="aad-kpi">
            <div><p className="aad-kpi-val">{totalClicks.toLocaleString()}</p><p className="aad-kpi-label">Clicks</p></div>
            <div className="aad-kpi-icon" style={{ background: "#faf5ff" }}><MousePointerClick size={16} color="#9333ea" /></div>
          </div>
        </div>

        {/* Filter bar */}
        <div className="aad-bar">
          <div className="aad-search">
            <Search size={14} color="#9ca3af" className="aad-search-icon" />
            <input placeholder="Search ad by product title…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="aad-select" value={status} onChange={e => setStatus(e.target.value as any)}>
            <option value="ALL">All Status</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>

        {/* Ads grid */}
        {paginated.length === 0 ? (
          <div className="aad-empty">No ads match your filters.</div>
        ) : (
          <div className="aad-grid">
            {paginated.map(a => {
              const sm = STATUS_META[a.adStatus] || STATUS_META.PENDING;
              return (
                <div key={a.id} className="aad-card">
                  {a.images?.[0]
                    ? <img src={a.images[0]} alt={a.title} className="aad-card-img" />
                    : <div className="aad-card-img-ph"><ShoppingBag size={28} color="#86efac" /></div>
                  }
                  <div className="aad-card-body">
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                      <p className="aad-card-title" title={a.title}>{a.title}</p>
                      {(() => {
                        // An approved ad is either live on the homepage or paused;
                        // say which, instead of a separate "Approved" + "Running".
                        const badge = a.adStatus === "APPROVED"
                          ? (a.adActive
                              ? { bg: "#f0fdf4", color: "#15803d", dot: "#22c55e", label: "Live" }
                              : { bg: "#f3f4f6", color: "#4b5563", dot: "#9ca3af", label: "Paused" })
                          : sm;
                        return (
                          <span className="aad-badge" style={{ background: badge.bg, color: badge.color, flexShrink: 0 }}>
                            <span style={{ width: 5, height: 5, borderRadius: "50%", background: badge.dot }} />{badge.label}
                          </span>
                        );
                      })()}
                    </div>
                    <div className="aad-stats" aria-label="Ad performance">
                      <div className="aad-stat" title="Times this ad was shown on the homepage">
                        <span className="aad-stat-label"><Eye size={12} />Views</span>
                        <span className="aad-stat-val">{(a.impressions || 0).toLocaleString()}</span>
                      </div>
                      <div className="aad-stat" title="Times someone clicked this ad">
                        <span className="aad-stat-label"><MousePointerClick size={12} />Clicks</span>
                        <span className="aad-stat-val">{(a.clicks || 0).toLocaleString()}</span>
                      </div>
                      <div className="aad-stat" title="Clicks ÷ views">
                        <span className="aad-stat-label"><Percent size={12} />Click rate</span>
                        <span className="aad-stat-val">
                          {a.impressions ? `${(((a.clicks || 0) / a.impressions) * 100).toFixed(1)}%` : "–"}
                        </span>
                      </div>
                    </div>
                    {/* `budget > 0` rather than `budget &&`: a 0 budget used to render a stray "0". */}
                    {(a.budget ?? 0) > 0 && (
                      <p className="aad-budget">Budget <b>₹{a.budget!.toLocaleString("en-IN")}</b></p>
                    )}
                  </div>
                  <div className="aad-card-foot">
                    {a.adStatus === "APPROVED" && (
                      <button
                        onClick={() => toggleActive(a.id, !!a.adActive)}
                        className={`aad-btn ${a.adActive ? "aad-btn-paused" : "aad-btn-run"}`}
                        title={a.adActive ? "Stop showing this ad on the homepage" : "Show this ad on the homepage again"}
                      >
                        {a.adActive ? <><Pause size={11} />Pause ad</> : <><Play size={11} />Resume ad</>}
                      </button>
                    )}
                    {a.adStatus !== "APPROVED" && (
                      <button onClick={() => updateStatus(a.id, "APPROVED")} className="aad-btn aad-btn-approve">
                        <CheckCircle size={11} />Approve
                      </button>
                    )}
                    {a.adStatus !== "REJECTED" && (
                      <button onClick={() => updateStatus(a.id, "REJECTED")} className="aad-btn aad-btn-reject">
                        <XCircle size={11} />Reject
                      </button>
                    )}
                    <button onClick={() => deleteAd(a.id)} className="aad-btn aad-btn-del"><Trash2 size={12} /></button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="aad-pagination">
            <span style={{ fontSize: 12.5, color: "#6b7280" }}>Page {page} of {totalPages}</span>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="aad-page-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}><ChevronLeft size={14} /></button>
              <button className="aad-page-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight size={14} /></button>
            </div>
          </div>
        )}

        {/* Multi-Banner Sponsored Ad Carousel Manager */}
        <div className="aad-banner-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
            <div>
              <p className="aad-banner-title">Sponsored Ad Banners (Dynamic Rotating Carousel)</p>
              <p className="aad-banner-sub">
                Add, edit, reorder, and pause multiple custom sponsored banners for Homepage ADV Space #1, ADV Space #2, or the Hero Carousel.
              </p>
            </div>
            <span className="aad-active-badge">
              {sponsoredBanners.filter((b) => b.active).length} Active / {sponsoredBanners.length} Total
            </span>
          </div>

          {/* Existing Sponsored Banners List */}
          {loadingSponsored ? (
            <div className="aad-banner-ph">Loading sponsored banners…</div>
          ) : sponsoredBanners.length === 0 ? (
            <div className="aad-banner-ph">
              No custom sponsored banners added yet. Use the form below to add your first rotating banner.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {sponsoredBanners.map((b, idx) => (
                <div
                  key={b.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    flexWrap: "wrap",
                    padding: 12,
                    borderRadius: 14,
                    border: editingBannerId === b.id ? "1.5px solid #16a34a" : "1px solid rgba(0,0,0,0.08)",
                    background: b.active ? "#fafdfb" : "#f9fafb",
                    opacity: b.active ? 1 : 0.72,
                  }}
                >
                  <div
                    style={{
                      width: 136,
                      height: 76,
                      borderRadius: 10,
                      overflow: "hidden",
                      background: "#fff",
                      border: "1px solid #e5e7eb",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: 4,
                      flexShrink: 0,
                    }}
                  >
                    <img
                      src={b.imageUrl}
                      alt={b.title}
                      style={{ width: "100%", height: "100%", objectFit: "contain" }}
                    />
                  </div>

                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
                      <strong style={{ fontSize: 14, color: "#111" }}>{b.title}</strong>
                      <span className={b.active ? "aad-active-badge" : "aad-stopped-badge"}>
                        {b.active ? "Active" : "Paused"}
                      </span>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "3px 9px",
                          borderRadius: 999,
                          background: "#eff6ff",
                          color: "#1d4ed8",
                        }}
                      >
                        {SLOT_LABELS[b.slot]}
                      </span>
                    </div>
                    <p style={{ margin: "0 0 4px", fontSize: 12.5, color: "#4b5563" }}>{b.subtitle}</p>
                    <p style={{ margin: 0, fontSize: 11.5, color: "#6b7280", display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <ExternalLink size={11} /> CTA: <strong>{b.ctaText}</strong> → {b.linkUrl}
                    </p>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      title="Move up"
                      disabled={idx === 0 || savingSponsored}
                      onClick={() => moveSponsoredBanner(idx, -1)}
                      className="aad-page-btn"
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      title="Move down"
                      disabled={idx === sponsoredBanners.length - 1 || savingSponsored}
                      onClick={() => moveSponsoredBanner(idx, 1)}
                      className="aad-page-btn"
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      disabled={savingSponsored}
                      onClick={() => startEditSponsored(b)}
                      className="aad-btn aad-btn-paused"
                    >
                      <Pencil size={11} /> Edit
                    </button>
                    <button
                      type="button"
                      disabled={savingSponsored}
                      onClick={() => toggleSponsoredBanner(b.id)}
                      className={`aad-btn ${b.active ? "aad-btn-paused" : "aad-btn-run"}`}
                    >
                      {b.active ? <><Pause size={11} /> Pause</> : <><Play size={11} /> Resume</>}
                    </button>
                    <button
                      type="button"
                      title="Delete banner"
                      disabled={savingSponsored}
                      onClick={() => deleteSponsoredBanner(b.id)}
                      className="aad-btn aad-btn-del"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add / Edit Sponsored Banner Form */}
          <div
            style={{
              borderTop: "1px solid #e5e7eb",
              paddingTop: 16,
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <p className="aad-banner-label" style={{ margin: 0, display: "inline-flex", alignItems: "center", gap: 6 }}>
                <ImageIcon size={14} color="#16a34a" />
                {editingBannerId ? "Edit Sponsored Banner" : "Add New Sponsored Banner"}
              </p>
              {editingBannerId && (
                <button
                  type="button"
                  onClick={resetSponsoredForm}
                  className="aad-btn aad-btn-paused"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
              <div>
                <p className="aad-banner-label">Banner Title</p>
                <input
                  className="aad-banner-input"
                  placeholder="e.g. The Future Moves on Electric"
                  value={sbTitle}
                  disabled={savingSponsored}
                  onChange={(e) => setSbTitle(e.target.value)}
                />
              </div>
              <div>
                <p className="aad-banner-label">Display Slot</p>
                <select
                  className="aad-banner-input"
                  value={sbSlot}
                  disabled={savingSponsored}
                  onChange={(e) => setSbSlot(e.target.value as SponsoredBannerSlot)}
                >
                  <option value="both">{SLOT_LABELS.both}</option>
                  <option value="slot1">{SLOT_LABELS.slot1}</option>
                  <option value="slot2">{SLOT_LABELS.slot2}</option>
                  <option value="all">{SLOT_LABELS.all}</option>
                </select>
              </div>
            </div>

            <div>
              <p className="aad-banner-label">Subtitle / Description</p>
              <input
                className="aad-banner-input"
                placeholder="Discover eco-certified solutions tailored for high-impact B2B procurement."
                value={sbSubtitle}
                disabled={savingSponsored}
                onChange={(e) => setSbSubtitle(e.target.value)}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
              <div>
                <p className="aad-banner-label">CTA Button Text</p>
                <input
                  className="aad-banner-input"
                  placeholder="Explore Offer"
                  value={sbCtaText}
                  disabled={savingSponsored}
                  onChange={(e) => setSbCtaText(e.target.value)}
                />
              </div>
              <div>
                <p className="aad-banner-label">Click Link URL</p>
                <input
                  className="aad-banner-input"
                  placeholder="/browse or https://..."
                  value={sbLinkUrl}
                  disabled={savingSponsored}
                  onChange={(e) => setSbLinkUrl(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12, alignItems: "end" }}>
              <div>
                <p className="aad-banner-label">Banner Image URL</p>
                <input
                  className="aad-banner-input"
                  placeholder="https://example.com/sponsored-banner.webp"
                  value={sbImageUrl}
                  disabled={savingSponsored}
                  onChange={(e) => {
                    setSbImageUrl(e.target.value);
                    setSbImagePreview(e.target.value);
                    setSbImageFile(null);
                  }}
                />
              </div>
              <label className="aad-upload-zone" style={{ padding: "10px 14px" }} aria-disabled={savingSponsored}>
                <input
                  type="file"
                  accept="image/*"
                  disabled={savingSponsored}
                  style={{ display: "none" }}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setSbImageFile(file);
                    setSbImagePreview(URL.createObjectURL(file));
                  }}
                />
                {sbImageFile ? `Selected: ${sbImageFile.name}` : "Or upload banner image from device"}
              </label>
            </div>

            {sbImagePreview && (
              <img
                src={sbImagePreview}
                alt="Sponsored banner preview"
                style={{
                  width: "100%",
                  maxHeight: 200,
                  objectFit: "contain",
                  background: "#f3faf5",
                  borderRadius: 12,
                  border: "1px solid #d1e7dd",
                  padding: 8,
                }}
              />
            )}

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={sbActive}
                  onChange={(e) => setSbActive(e.target.checked)}
                />
                Active immediately on Homepage
              </label>

              <button
                type="button"
                onClick={handleSaveSponsoredBanner}
                className="aad-banner-save"
                disabled={savingSponsored}
              >
                {savingSponsored ? (
                  <Loader2 size={15} className="aad-banner-spinner" />
                ) : (
                  <Plus size={15} />
                )}
                {savingSponsored
                  ? "Saving…"
                  : editingBannerId
                    ? "Save Banner Changes"
                    : "Add Sponsored Banner"}
              </button>
            </div>
          </div>
        </div>

        {/* Banner section */}
        <div className="aad-banner-card">
          <div>
            <p className="aad-banner-title">Homepage Hero Banner</p>
            <p className="aad-banner-sub">Manage your main marketing banner displayed on the homepage</p>
          </div>

          <div className="aad-banner-status-row">
            <div>
              <p style={{ fontSize: 11, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: ".05em", margin: "0 0 6px" }}>Banner Status</p>
              {currentBanner
                ? <span className={currentBanner.active ? "aad-active-badge" : "aad-stopped-badge"}>{currentBanner.active ? "Active" : "Stopped"}</span>
                : <span style={{ fontSize: 13, color: "#9ca3af" }}>No banner uploaded</span>
              }
            </div>
            {currentBanner && (
              <div className="aad-banner-btns">
                <button onClick={toggleBanner} className="aad-banner-toggle" disabled={bannerBusy}>{currentBanner.active ? "Pause Banner" : "Activate Banner"}</button>
                <button onClick={deleteBanner} className="aad-banner-del" disabled={bannerBusy}>Delete Banner</button>
              </div>
            )}
          </div>

          <div>
            <p style={{ fontSize: 11, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: ".05em", margin: "0 0 8px" }}>Current Preview</p>
            {loadingBanner
              ? <div className="aad-banner-ph">Loading banner…</div>
              : currentBanner?.imageUrl
                ? <img src={currentBanner.imageUrl} alt="banner" className="aad-banner-img" />
                : <div className="aad-banner-ph">No banner uploaded yet</div>
            }
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div>
              <p className="aad-banner-label">Upload New Banner</p>
              <p style={{ fontSize: 12, color: "#9ca3af", margin: "0 0 10px" }}>Recommended: 1920×850px · Max 500KB · WebP preferred</p>
              <input className="aad-banner-input" placeholder="https://example.com/banner.webp" value={bannerUrl} disabled={bannerBusy} onChange={e => { setBannerUrl(e.target.value); setBannerPreview(e.target.value); }} />
            </div>
            <label className="aad-upload-zone" aria-disabled={bannerBusy}>
              <input type="file" accept="image/*" disabled={bannerBusy} style={{ display: "none" }} onChange={e => {
                const file = e.target.files?.[0];
                if (!file) return;
                setBannerImage(file);
                setBannerPreview(URL.createObjectURL(file));
              }} />
              Or upload from device
            </label>
            {bannerPreview && (
              <img src={bannerPreview} alt="banner preview" style={{ width: "100%", height: "auto", maxHeight: 220, objectFit: "contain", objectPosition: "center", background: "#e9f3ec", borderRadius: 12, border: "1px solid rgba(0,0,0,.08)" }} />
            )}
            <div>
              <button onClick={uploadBanner} className="aad-banner-save" disabled={bannerBusy} aria-busy={savingBanner}>
                {savingBanner && <Loader2 size={16} className="aad-banner-spinner" aria-hidden="true" />}
                {bannerSavePhase === "uploading" ? "Uploading…" : bannerSavePhase === "saving" ? "Saving…" : currentBanner ? "Update Banner" : "Upload Banner"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
