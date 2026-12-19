export type GeoPoint = {
  lat: number;
  lng: number;
};

export type UserLocation = {
  lat: number;
  lng: number;
  city: string;
  state: string;
  label: string;
  source: "gps" | "manual";
};

export type KnownPlace = {
  name: string;
  state: string;
  lat: number;
  lng: number;
  aliases?: string[];
};

export const INDIAN_HUBS: KnownPlace[] = [
  { name: "Mumbai", state: "Maharashtra", lat: 19.076, lng: 72.8777, aliases: ["bombay", "navi mumbai", "thane"] },
  { name: "Delhi", state: "Delhi", lat: 28.6139, lng: 77.209, aliases: ["new delhi", "delhi-ncr", "ncr", "noida", "faridabad", "ghaziabad"] },
  { name: "Gurugram", state: "Haryana", lat: 28.4595, lng: 77.0266, aliases: ["gurgaon"] },
  { name: "Bengaluru", state: "Karnataka", lat: 12.9716, lng: 77.5946, aliases: ["bangalore", "bengaluru urban"] },
  { name: "Chennai", state: "Tamil Nadu", lat: 13.0827, lng: 80.2707, aliases: ["madras"] },
  { name: "Hyderabad", state: "Telangana", lat: 17.385, lng: 78.4867, aliases: ["secunderabad"] },
  { name: "Pune", state: "Maharashtra", lat: 18.5204, lng: 73.8567, aliases: ["pimpri", "chinchwad", "chakan"] },
  { name: "Ahmedabad", state: "Gujarat", lat: 23.0225, lng: 72.5714, aliases: ["gandhinagar"] },
  { name: "Kolkata", state: "West Bengal", lat: 22.5726, lng: 88.3639, aliases: ["calcutta", "howrah"] },
  { name: "Surat", state: "Gujarat", lat: 21.1702, lng: 72.8311 },
  { name: "Jaipur", state: "Rajasthan", lat: 26.9124, lng: 75.7873 },
  { name: "Lucknow", state: "Uttar Pradesh", lat: 26.8467, lng: 80.9462 },
  { name: "Kanpur", state: "Uttar Pradesh", lat: 26.4499, lng: 80.3319 },
  { name: "Nagpur", state: "Maharashtra", lat: 21.1458, lng: 79.0882 },
  { name: "Indore", state: "Madhya Pradesh", lat: 22.7196, lng: 75.8577 },
  { name: "Bhopal", state: "Madhya Pradesh", lat: 23.2599, lng: 77.4126 },
  { name: "Visakhapatnam", state: "Andhra Pradesh", lat: 17.6868, lng: 83.2185, aliases: ["vizag"] },
  { name: "Patna", state: "Bihar", lat: 25.5941, lng: 85.1376 },
  { name: "Vadodara", state: "Gujarat", lat: 22.3072, lng: 73.1812, aliases: ["baroda"] },
  { name: "Rajkot", state: "Gujarat", lat: 22.3039, lng: 70.8022 },
  { name: "Ludhiana", state: "Punjab", lat: 30.901, lng: 75.8573 },
  { name: "Amritsar", state: "Punjab", lat: 31.634, lng: 74.8723 },
  { name: "Chandigarh", state: "Chandigarh", lat: 30.7333, lng: 76.7794, aliases: ["mohali", "panchkula"] },
  { name: "Coimbatore", state: "Tamil Nadu", lat: 11.0168, lng: 76.9558 },
  { name: "Madurai", state: "Tamil Nadu", lat: 9.9252, lng: 78.1198 },
  { name: "Vellore", state: "Tamil Nadu", lat: 12.9165, lng: 79.1325, aliases: ["vaniyambadi", "ambur", "tirupattur"] },
  { name: "Tiruppur", state: "Tamil Nadu", lat: 11.1085, lng: 77.3411, aliases: ["tirupur"] },
  { name: "Salem", state: "Tamil Nadu", lat: 11.6643, lng: 78.146 },
  { name: "Erode", state: "Tamil Nadu", lat: 11.341, lng: 77.7172 },
  { name: "Kochi", state: "Kerala", lat: 9.9312, lng: 76.2673, aliases: ["cochin", "ernakulam"] },
  { name: "Thiruvananthapuram", state: "Kerala", lat: 8.5241, lng: 76.9366, aliases: ["trivandrum"] },
  { name: "Kozhikode", state: "Kerala", lat: 11.2588, lng: 75.7804, aliases: ["calicut"] },
  { name: "Thrissur", state: "Kerala", lat: 10.5276, lng: 76.2144 },
  { name: "Mysuru", state: "Karnataka", lat: 12.2958, lng: 76.6394, aliases: ["mysore"] },
  { name: "Mangaluru", state: "Karnataka", lat: 12.9141, lng: 74.856, aliases: ["mangalore"] },
  { name: "Hubballi", state: "Karnataka", lat: 15.3647, lng: 75.124, aliases: ["hubli", "dharwad"] },
  { name: "Nashik", state: "Maharashtra", lat: 19.9975, lng: 73.7898 },
  { name: "Aurangabad", state: "Maharashtra", lat: 19.8762, lng: 75.3433, aliases: ["chhatrapati sambhajinagar"] },
  { name: "Kolhapur", state: "Maharashtra", lat: 16.705, lng: 74.2433 },
  { name: "Bhubaneswar", state: "Odisha", lat: 20.2961, lng: 85.8245, aliases: ["cuttack"] },
  { name: "Guwahati", state: "Assam", lat: 26.1445, lng: 91.7362 },
  { name: "Ranchi", state: "Jharkhand", lat: 23.3441, lng: 85.3096 },
  { name: "Jamshedpur", state: "Jharkhand", lat: 22.8046, lng: 86.2029 },
  { name: "Raipur", state: "Chhattisgarh", lat: 21.2514, lng: 81.6296 },
  { name: "Dehradun", state: "Uttarakhand", lat: 30.3165, lng: 78.0322, aliases: ["haridwar", "roorkee"] },
  { name: "Agra", state: "Uttar Pradesh", lat: 27.1767, lng: 78.0081 },
  { name: "Varanasi", state: "Uttar Pradesh", lat: 25.3176, lng: 82.9739 },
  { name: "Meerut", state: "Uttar Pradesh", lat: 28.9845, lng: 77.7064 },
  { name: "Moradabad", state: "Uttar Pradesh", lat: 28.8386, lng: 78.7733 },
  { name: "Jodhpur", state: "Rajasthan", lat: 26.2389, lng: 73.0243 },
  { name: "Udaipur", state: "Rajasthan", lat: 24.5854, lng: 73.7125 },
  { name: "Kota", state: "Rajasthan", lat: 25.2138, lng: 75.8648 },
  { name: "Vijayawada", state: "Andhra Pradesh", lat: 16.5062, lng: 80.648, aliases: ["guntur"] },
  { name: "Tirupati", state: "Andhra Pradesh", lat: 13.6288, lng: 79.4192 },
  { name: "Warangal", state: "Telangana", lat: 17.9689, lng: 79.5941 },
  { name: "Panaji", state: "Goa", lat: 15.4909, lng: 73.8278, aliases: ["goa", "margao"] },
  { name: "Shimla", state: "Himachal Pradesh", lat: 31.1048, lng: 77.1734, aliases: ["baddi", "solan"] },
  { name: "Srinagar", state: "Jammu and Kashmir", lat: 34.0837, lng: 74.7973, aliases: ["jammu"] },
  { name: "Puducherry", state: "Puducherry", lat: 11.9416, lng: 79.8083, aliases: ["pondicherry"] },
  { name: "Siliguri", state: "West Bengal", lat: 26.7271, lng: 88.3953 },
  { name: "Vapi", state: "Gujarat", lat: 20.3893, lng: 72.9106, aliases: ["valsad", "ankleshwar", "bharuch"] },
];

export const STATE_CENTERS: Record<string, GeoPoint> = {
  "andhra pradesh": { lat: 15.9129, lng: 79.74 },
  "arunachal pradesh": { lat: 28.218, lng: 94.7278 },
  assam: { lat: 26.2006, lng: 92.9376 },
  bihar: { lat: 25.0961, lng: 85.3131 },
  chandigarh: { lat: 30.7333, lng: 76.7794 },
  chhattisgarh: { lat: 21.2787, lng: 81.8661 },
  delhi: { lat: 28.6139, lng: 77.209 },
  "new delhi": { lat: 28.6139, lng: 77.209 },
  goa: { lat: 15.2993, lng: 74.124 },
  gujarat: { lat: 22.2587, lng: 71.1924 },
  haryana: { lat: 29.0588, lng: 76.0856 },
  "himachal pradesh": { lat: 31.1048, lng: 77.1734 },
  "jammu and kashmir": { lat: 33.7782, lng: 76.5762 },
  jharkhand: { lat: 23.6102, lng: 85.2799 },
  karnataka: { lat: 15.3173, lng: 75.7139 },
  kerala: { lat: 10.8505, lng: 76.2711 },
  "madhya pradesh": { lat: 22.9734, lng: 78.6569 },
  maharashtra: { lat: 19.7515, lng: 75.7139 },
  manipur: { lat: 24.6637, lng: 93.9063 },
  meghalaya: { lat: 25.467, lng: 91.3662 },
  mizoram: { lat: 23.1645, lng: 92.9376 },
  nagaland: { lat: 26.1584, lng: 94.5624 },
  odisha: { lat: 20.9517, lng: 85.0985 },
  orissa: { lat: 20.9517, lng: 85.0985 },
  puducherry: { lat: 11.9416, lng: 79.8083 },
  punjab: { lat: 31.1471, lng: 75.3412 },
  rajasthan: { lat: 27.0238, lng: 74.2179 },
  sikkim: { lat: 27.533, lng: 88.5122 },
  "tamil nadu": { lat: 11.1271, lng: 78.6569 },
  tamilnadu: { lat: 11.1271, lng: 78.6569 },
  telangana: { lat: 18.1124, lng: 79.0193 },
  tripura: { lat: 23.9408, lng: 91.9882 },
  "uttar pradesh": { lat: 26.8467, lng: 80.9462 },
  uttarakhand: { lat: 30.0668, lng: 79.0193 },
  "west bengal": { lat: 22.9868, lng: 87.855 },
};

export const QUICK_SELECT_CITIES = [
  "Mumbai",
  "Delhi",
  "Bengaluru",
  "Chennai",
  "Hyderabad",
  "Pune",
  "Ahmedabad",
  "Kolkata",
  "Gurugram",
  "Jaipur",
  "Coimbatore",
  "Indore",
  "Surat",
  "Kochi",
  "Chandigarh",
] as const;

export const USER_LOCATION_STORAGE_KEY = "sg_hyperlocal_location_v1";
export const USER_LOCATION_CHANGED_EVENT = "sg:hyperlocal-location-changed";

function norm(value?: string | null) {
  return (value || "").toLowerCase().replace(/[^a-z0-9\s-]/g, " ").replace(/\s+/g, " ").trim();
}

/** Deterministic small offset so vendors in the same city don't stack on one pixel. */
function hashJitter(seed: string): GeoPoint {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const latOff = (((h & 0xffff) / 0xffff) - 0.5) * 0.045;
  const lngOff = ((((h >>> 16) & 0xffff) / 0xffff) - 0.5) * 0.045;
  return { lat: latOff, lng: lngOff };
}

/** Resolve coordinates from vendor city / state / location text. */
export function resolvePlaceCoordinates(
  input: { city?: string; state?: string; location?: string; id?: string },
  applyJitter = true,
): GeoPoint | null {
  const combined = norm([input.city, input.location, input.state].filter(Boolean).join(" "));
  const cityNorm = norm(input.city);
  const stateNorm = norm(input.state);

  let match: GeoPoint | null = null;

  for (const hub of INDIAN_HUBS) {
    const names = [norm(hub.name), ...(hub.aliases || []).map(norm)];
    if (
      (cityNorm && names.some((n) => cityNorm === n || cityNorm.includes(n))) ||
      (combined && names.some((n) => n.length >= 4 && combined.includes(n)))
    ) {
      match = { lat: hub.lat, lng: hub.lng };
      break;
    }
  }

  if (!match && stateNorm) {
    if (STATE_CENTERS[stateNorm]) {
      match = { ...STATE_CENTERS[stateNorm] };
    } else {
      for (const [key, coords] of Object.entries(STATE_CENTERS)) {
        if (stateNorm.includes(key) || combined.includes(key)) {
          match = { ...coords };
          break;
        }
      }
    }
  }

  if (!match && combined) {
    for (const [key, coords] of Object.entries(STATE_CENTERS)) {
      if (combined.includes(key)) {
        match = { ...coords };
        break;
      }
    }
  }

  if (!match) return null;
  if (!applyJitter || !input.id) return match;

  const offset = hashJitter(input.id);
  return {
    lat: Number((match.lat + offset.lat).toFixed(5)),
    lng: Number((match.lng + offset.lng).toFixed(5)),
  };
}

/** Haversine distance in kilometers between two coordinates. */
export function haversineDistanceKm(a: GeoPoint, b: GeoPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function formatDistanceKm(km: number | null | undefined): string {
  if (km === null || km === undefined || !Number.isFinite(km)) return "";
  if (km < 1) return "< 1 km away";
  if (km < 10) return `${km.toFixed(1)} km away`;
  return `${Math.round(km).toLocaleString("en-IN")} km away`;
}

/** Find nearest Indian hub for a GPS coordinate pair. */
export function findNearestHub(point: GeoPoint): KnownPlace {
  let best = INDIAN_HUBS[0];
  let bestDist = Infinity;
  for (const hub of INDIAN_HUBS) {
    const dist = haversineDistanceKm(point, hub);
    if (dist < bestDist) {
      bestDist = dist;
      best = hub;
    }
  }
  return best;
}

export function getHubByName(cityName: string): UserLocation | null {
  const target = norm(cityName);
  const hub = INDIAN_HUBS.find(
    (h) => norm(h.name) === target || (h.aliases || []).some((a) => norm(a) === target),
  );
  if (!hub) return null;
  return {
    lat: hub.lat,
    lng: hub.lng,
    city: hub.name,
    state: hub.state,
    label: `${hub.name}, ${hub.state}`,
    source: "manual",
  };
}

export function buildGoogleMapsDirectionsUrl(
  origin: GeoPoint | null,
  destination: { lat?: number; lng?: number; address?: string },
): string {
  const dest = destination.address?.trim()
    ? destination.address.trim()
    : destination.lat !== undefined && destination.lng !== undefined
      ? `${destination.lat},${destination.lng}`
      : "";
  const params = new URLSearchParams({ api: "1", destination: dest });
  if (origin) {
    params.set("origin", `${origin.lat},${origin.lng}`);
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function readStoredUserLocation(): UserLocation | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(USER_LOCATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserLocation>;
    if (typeof parsed.lat === "number" && typeof parsed.lng === "number" && parsed.city) {
      return {
        lat: parsed.lat,
        lng: parsed.lng,
        city: parsed.city,
        state: parsed.state || "",
        label: parsed.label || parsed.city,
        source: parsed.source === "gps" ? "gps" : "manual",
      };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function saveStoredUserLocation(loc: UserLocation | null) {
  if (typeof window === "undefined") return;
  try {
    if (!loc) {
      window.localStorage.removeItem(USER_LOCATION_STORAGE_KEY);
    } else {
      window.localStorage.setItem(USER_LOCATION_STORAGE_KEY, JSON.stringify(loc));
    }
    window.dispatchEvent(new Event(USER_LOCATION_CHANGED_EVENT));
  } catch {
    // ignore storage errors
  }
}
