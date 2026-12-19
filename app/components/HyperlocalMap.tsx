"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import "leaflet/dist/leaflet.css";
import {
  buildGoogleMapsDirectionsUrl,
  formatDistanceKm,
  haversineDistanceKm,
  resolvePlaceCoordinates,
  type GeoPoint,
  type UserLocation,
} from "@/lib/geo";
import { vendorHref } from "@/lib/slug";
import {
  FiCheckCircle,
  FiCrosshair,
  FiExternalLink,
  FiMapPin,
  FiNavigation,
  FiX,
} from "react-icons/fi";

export type MapVendorPin = {
  id: string;
  slug?: string;
  companyName: string;
  category?: string;
  city?: string;
  state?: string;
  country?: string;
  location?: string;
  logoUrl?: string;
  isUnclaimed?: boolean;
};

type ResolvedPin = MapVendorPin & {
  coords: GeoPoint;
  distanceKm: number | null;
  addressLabel: string;
};

type HyperlocalMapProps = {
  vendors: MapVendorPin[];
  userLocation: UserLocation | null;
  selectedVendorId?: string | null;
  onSelectVendor?: (vendorId: string | null) => void;
  onDetectLocation?: () => void;
  detectingLocation?: boolean;
  height?: number;
};

export default function HyperlocalMap({
  vendors,
  userLocation,
  selectedVendorId = null,
  onSelectVendor,
  onDetectLocation,
  detectingLocation = false,
  height = 440,
}: HyperlocalMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const layerGroupRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const leafletRef = useRef<any>(null);
  const [mapReady, setMapReady] = useState(false);

  const resolvedPins = useMemo<ResolvedPin[]>(() => {
    const out: ResolvedPin[] = [];
    for (const v of vendors) {
      const coords = resolvePlaceCoordinates({
        id: v.id,
        city: v.city,
        state: v.state,
        location: v.location,
      });
      if (!coords) continue;
      const addressLabel =
        [v.city, v.state, v.country].filter(Boolean).join(", ") ||
        v.location ||
        "India";
      const distanceKm = userLocation
        ? haversineDistanceKm(userLocation, coords)
        : null;
      out.push({ ...v, coords, distanceKm, addressLabel });
    }
    if (userLocation) {
      out.sort((a, b) => (a.distanceKm ?? 999999) - (b.distanceKm ?? 999999));
    }
    return out;
  }, [vendors, userLocation]);

  const selectedPin = useMemo(
    () => resolvedPins.find((p) => p.id === selectedVendorId) || null,
    [resolvedPins, selectedVendorId],
  );

  // Initialize Leaflet map once on the client
  useEffect(() => {
    let cancelled = false;

    async function init() {
      if (!containerRef.current || mapRef.current) return;
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;
      leafletRef.current = L;

      const map = L.map(containerRef.current, {
        center: [21.1458, 79.0882], // Center of India
        zoom: 5,
        scrollWheelZoom: false,
        zoomControl: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 18,
      }).addTo(map);

      layerGroupRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      setMapReady(true);

      setTimeout(() => {
        map.invalidateSize();
      }, 120);
    }

    void init();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, []);

  // Re-render markers and User -> Business route polyline whenever data changes
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!mapReady || !L || !map || !group) return;

    group.clearLayers();
    const boundsPoints: Array<[number, number]> = [];

    // User location marker
    if (userLocation) {
      boundsPoints.push([userLocation.lat, userLocation.lng]);
      const userIcon = L.divIcon({
        className: "sg-map-user-pin-wrap",
        html: `<div class="sg-map-user-pin"><span class="sg-map-user-pulse"></span><span class="sg-map-user-dot"></span></div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });
      L.marker([userLocation.lat, userLocation.lng], { icon: userIcon, zIndexOffset: 1000 })
        .bindTooltip(`You (${userLocation.label})`, { direction: "top", offset: [0, -10] })
        .addTo(group);
    }

    // Vendor markers
    for (const pin of resolvedPins) {
      const isSelected = pin.id === selectedVendorId;
      boundsPoints.push([pin.coords.lat, pin.coords.lng]);

      const markerIcon = L.divIcon({
        className: "sg-map-vendor-pin-wrap",
        html: `<div class="sg-map-vendor-pin${pin.isUnclaimed ? " is-unclaimed" : ""}${isSelected ? " is-selected" : ""}">
          <span>${pin.companyName.slice(0, 1).toUpperCase()}</span>
        </div>`,
        iconSize: isSelected ? [38, 38] : [30, 30],
        iconAnchor: isSelected ? [19, 19] : [15, 15],
      });

      const distLabel = pin.distanceKm !== null ? ` · ${formatDistanceKm(pin.distanceKm)}` : "";
      const marker = L.marker([pin.coords.lat, pin.coords.lng], {
        icon: markerIcon,
        zIndexOffset: isSelected ? 900 : 100,
      })
        .bindTooltip(`${pin.companyName}${distLabel}`, { direction: "top", offset: [0, -12] })
        .addTo(group);

      marker.on("click", () => {
        onSelectVendor?.(pin.id);
      });
    }

    // Draw dashed route line between user location & selected vendor
    if (userLocation && selectedPin) {
      const routeCoords: Array<[number, number]> = [
        [userLocation.lat, userLocation.lng],
        [selectedPin.coords.lat, selectedPin.coords.lng],
      ];
      L.polyline(routeCoords, {
        color: "#0b6e4f",
        weight: 3.5,
        opacity: 0.9,
        dashArray: "8 8",
      }).addTo(group);

      // Midpoint distance pill
      const midLat = (userLocation.lat + selectedPin.coords.lat) / 2;
      const midLng = (userLocation.lng + selectedPin.coords.lng) / 2;
      if (selectedPin.distanceKm !== null) {
        const badgeIcon = L.divIcon({
          className: "sg-map-dist-badge-wrap",
          html: `<div class="sg-map-dist-badge">${formatDistanceKm(selectedPin.distanceKm)}</div>`,
          iconSize: [110, 26],
          iconAnchor: [55, 13],
        });
        L.marker([midLat, midLng], { icon: badgeIcon, interactive: false, zIndexOffset: 950 }).addTo(group);
      }

      map.fitBounds(L.latLngBounds(routeCoords), { padding: [56, 56], maxZoom: 12 });
      return;
    }

    if (selectedPin) {
      map.setView([selectedPin.coords.lat, selectedPin.coords.lng], 11, { animate: true });
      return;
    }

    if (boundsPoints.length === 1) {
      map.setView(boundsPoints[0], 10);
    } else if (boundsPoints.length > 1) {
      map.fitBounds(L.latLngBounds(boundsPoints), { padding: [44, 44], maxZoom: 11 });
    } else {
      map.setView([21.1458, 79.0882], 5);
    }
  }, [mapReady, resolvedPins, userLocation, selectedVendorId, selectedPin, onSelectVendor]);

  return (
    <div className="sg-hmap-shell">
      <style>{`
        .sg-hmap-shell {
          position: relative;
          border-radius: 16px;
          overflow: hidden;
          border: 1px solid #d1e7dd;
          background: #eef6f1;
          box-shadow: 0 8px 28px rgba(10, 48, 28, 0.08);
        }
        .sg-hmap-topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
          padding: 10px 14px;
          background: #ffffff;
          border-bottom: 1px solid #e5e7eb;
          font-size: 12.5px;
        }
        .sg-hmap-legend {
          display: flex;
          align-items: center;
          gap: 14px;
          flex-wrap: wrap;
          color: #374151;
          font-weight: 600;
        }
        .sg-hmap-dot {
          display: inline-block;
          width: 10px;
          height: 10px;
          border-radius: 50%;
          margin-right: 5px;
          vertical-align: middle;
        }
        .sg-hmap-canvas {
          width: 100%;
          z-index: 1;
        }
        .sg-map-user-pin {
          position: relative;
          width: 28px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .sg-map-user-pulse {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          background: rgba(37, 99, 235, 0.28);
          animation: sgMapPulse 1.8s ease-out infinite;
        }
        .sg-map-user-dot {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: #2563eb;
          border: 3px solid #ffffff;
          box-shadow: 0 2px 8px rgba(37, 99, 235, 0.55);
          position: relative;
          z-index: 2;
        }
        @keyframes sgMapPulse {
          0% { transform: scale(0.75); opacity: 0.9; }
          100% { transform: scale(1.75); opacity: 0; }
        }
        .sg-map-vendor-pin {
          width: 30px;
          height: 30px;
          border-radius: 50% 50% 50% 4px;
          transform: rotate(-45deg);
          background: #15803d;
          color: #ffffff;
          border: 2.5px solid #ffffff;
          box-shadow: 0 4px 12px rgba(15, 76, 40, 0.35);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          font-weight: 800;
          transition: transform 0.15s ease, background 0.15s ease;
        }
        .sg-map-vendor-pin span {
          transform: rotate(45deg);
        }
        .sg-map-vendor-pin.is-unclaimed {
          background: #d97706;
        }
        .sg-map-vendor-pin.is-selected {
          width: 38px;
          height: 38px;
          background: #064e3b;
          border-color: #86efac;
          font-size: 14px;
          box-shadow: 0 8px 20px rgba(6, 78, 59, 0.45);
        }
        .sg-map-dist-badge {
          background: #064e3b;
          color: #ffffff;
          font-size: 11px;
          font-weight: 700;
          padding: 4px 10px;
          border-radius: 999px;
          text-align: center;
          white-space: nowrap;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.22);
          border: 1.5px solid #ffffff;
        }
        .sg-hmap-card {
          position: absolute;
          left: 14px;
          right: 14px;
          bottom: 14px;
          z-index: 420;
          background: rgba(255, 255, 255, 0.97);
          backdrop-filter: blur(8px);
          border: 1px solid #d1fae5;
          border-radius: 14px;
          padding: 12px 14px;
          box-shadow: 0 12px 32px rgba(6, 40, 24, 0.18);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
        }
        .sg-hmap-card-info {
          min-width: 0;
          flex: 1;
        }
        .sg-hmap-card-title {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 14.5px;
          font-weight: 800;
          color: #111827;
          margin: 0 0 3px;
        }
        .sg-hmap-card-meta {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
          font-size: 12px;
          color: #4b5563;
        }
        .sg-hmap-route-pill {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          background: #ecfdf5;
          color: #065f46;
          border: 1px solid #a7f3d0;
          padding: 2px 8px;
          border-radius: 999px;
          font-weight: 700;
          font-size: 11px;
        }
        .sg-hmap-card-actions {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
        }
        .sg-hmap-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 8px 12px;
          border-radius: 8px;
          font-size: 12px;
          font-weight: 700;
          text-decoration: none;
          cursor: pointer;
          border: 1px solid transparent;
          transition: all 0.15s ease;
        }
        .sg-hmap-btn-primary {
          background: #14532d;
          color: #ffffff;
        }
        .sg-hmap-btn-primary:hover {
          background: #064e3b;
        }
        .sg-hmap-btn-outline {
          background: #ffffff;
          color: #1f2937;
          border-color: #d1d5db;
        }
        .sg-hmap-btn-outline:hover {
          background: #f9fafb;
        }
      `}</style>

      <div className="sg-hmap-topbar">
        <div className="sg-hmap-legend">
          <span>
            <span className="sg-hmap-dot" style={{ background: "#2563eb" }} />
            {userLocation ? `Your Location: ${userLocation.label}` : "Your Location (not set)"}
          </span>
          <span>
            <span className="sg-hmap-dot" style={{ background: "#15803d" }} />
            Verified Business ({resolvedPins.filter((p) => !p.isUnclaimed).length})
          </span>
          {resolvedPins.some((p) => p.isUnclaimed) && (
            <span>
              <span className="sg-hmap-dot" style={{ background: "#d97706" }} />
              Unclaimed ({resolvedPins.filter((p) => p.isUnclaimed).length})
            </span>
          )}
        </div>
        {onDetectLocation && (
          <button
            type="button"
            onClick={onDetectLocation}
            disabled={detectingLocation}
            className="sg-hmap-btn sg-hmap-btn-outline"
            style={{ padding: "5px 10px" }}
          >
            <FiCrosshair size={13} />
            {detectingLocation ? "Locating…" : userLocation ? "Update My Location" : "Detect My Location"}
          </button>
        )}
      </div>

      <div
        ref={containerRef}
        className="sg-hmap-canvas"
        style={{ height }}
        aria-label="Interactive hyperlocal map showing your location and nearby sustainable businesses"
      />

      {selectedPin && (
        <div className="sg-hmap-card">
          <div className="sg-hmap-card-info">
            <h4 className="sg-hmap-card-title">
              {selectedPin.companyName}
              {!selectedPin.isUnclaimed && (
                <FiCheckCircle size={14} color="#15803d" title="Verified Business" />
              )}
            </h4>
            <div className="sg-hmap-card-meta">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                <FiMapPin size={12} /> {selectedPin.addressLabel}
              </span>
              {selectedPin.category && (
                <span style={{ color: "#15803d", fontWeight: 600 }}>{selectedPin.category}</span>
              )}
              {selectedPin.distanceKm !== null && (
                <span className="sg-hmap-route-pill">
                  <FiNavigation size={11} />
                  {formatDistanceKm(selectedPin.distanceKm)}
                </span>
              )}
            </div>
          </div>

          <div className="sg-hmap-card-actions">
            <a
              href={buildGoogleMapsDirectionsUrl(userLocation, {
                lat: selectedPin.coords.lat,
                lng: selectedPin.coords.lng,
                address: `${selectedPin.companyName}, ${selectedPin.addressLabel}`,
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="sg-hmap-btn sg-hmap-btn-primary"
            >
              <FiNavigation size={12} /> Get Directions <FiExternalLink size={11} />
            </a>
            <Link
              href={vendorHref(selectedPin.id, selectedPin.slug)}
              className="sg-hmap-btn sg-hmap-btn-outline"
            >
              View Profile
            </Link>
            <button
              type="button"
              aria-label="Close selected business"
              onClick={() => onSelectVendor?.(null)}
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                border: "1px solid #e5e7eb",
                background: "#fff",
                color: "#6b7280",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <FiX size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
