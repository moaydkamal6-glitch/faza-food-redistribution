export interface GeoPoint {
  lat: number
  lng: number
}

export interface ResolvedCoordinates extends GeoPoint {
  isExact: boolean
}

interface GovernorateCoordEntry {
  key: string
  lat: number
  lng: number
  keywords: string[]
}

export const JORDAN_DEFAULT_CENTER: GeoPoint = {
  lat: 31.9539,
  lng: 35.9106,
}

export const JORDAN_MAP_CENTER: GeoPoint = {
  lat: 31.45,
  lng: 36.15,
}

export const JORDAN_GOVERNORATE_COORDS: GovernorateCoordEntry[] = [
  {
    key: "amman",
    lat: 31.9539,
    lng: 35.9106,
    keywords: ["amman", "عمان", "عمّان", "العاصمة", "عبدون", "العبدلي", "الشميساني", "صويلح", "مرج الحمام", "جاوا"],
  },
  {
    key: "irbid",
    lat: 32.5568,
    lng: 35.8469,
    keywords: ["irbid", "اربد", "إربد", "الرمثا", "ramtha"],
  },
  {
    key: "zarqa",
    lat: 32.0728,
    lng: 36.088,
    keywords: ["zarqa", "الزرقاء", "زرقاء", "الرصيفة", "russeifa"],
  },
  {
    key: "balqa",
    lat: 32.0392,
    lng: 35.7272,
    keywords: ["balqa", "البلقاء", "بلقاء", "السلط", "salt", "الفحيص"],
  },
  {
    key: "madaba",
    lat: 31.716,
    lng: 35.7939,
    keywords: ["madaba", "مادبا", "مأدبا"],
  },
  {
    key: "mafraq",
    lat: 32.3429,
    lng: 36.208,
    keywords: ["mafraq", "المفرق", "مفرق"],
  },
  {
    key: "jerash",
    lat: 32.2747,
    lng: 35.8961,
    keywords: ["jerash", "جرش"],
  },
  {
    key: "ajloun",
    lat: 32.3326,
    lng: 35.7517,
    keywords: ["ajloun", "عجلون"],
  },
  {
    key: "karak",
    lat: 31.1853,
    lng: 35.7048,
    keywords: ["karak", "الكرك", "كرك"],
  },
  {
    key: "tafilah",
    lat: 30.8337,
    lng: 35.6161,
    keywords: ["tafilah", "tafila", "الطفيلة", "طفيلة"],
  },
  {
    key: "maan",
    lat: 30.1927,
    lng: 35.7342,
    keywords: ["maan", "ma'an", "معان", "البتراء", "petra"],
  },
  {
    key: "aqaba",
    lat: 29.5321,
    lng: 35.0063,
    keywords: ["aqaba", "العقبة", "عقبة"],
  },
]

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[\u064B-\u0652]/g, "")
    .trim()
}

function deterministicOffset(seed: string): GeoPoint {
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 100000
  }
  const angle = (hash % 360) * (Math.PI / 180)
  const radius = 0.006 + ((hash % 100) / 100) * 0.014
  return {
    lat: Math.sin(angle) * radius,
    lng: Math.cos(angle) * radius,
  }
}

export function getGovernorateCoordinates(location: string): GeoPoint {
  const normalized = normalizeText(location)
  for (const entry of JORDAN_GOVERNORATE_COORDS) {
    const matched = entry.keywords.some((kw) =>
      normalized.includes(normalizeText(kw))
    )
    if (matched) {
      return { lat: entry.lat, lng: entry.lng }
    }
  }
  return JORDAN_DEFAULT_CENTER
}

export function resolveDonationCoordinates(
  location: string,
  latitude?: number | null,
  longitude?: number | null,
  seedId?: string
): ResolvedCoordinates {
  if (
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude)
  ) {
    return { lat: latitude, lng: longitude, isExact: true }
  }

  const base = getGovernorateCoordinates(location)
  if (!seedId) {
    return { ...base, isExact: false }
  }

  const offset = deterministicOffset(seedId)
  return {
    lat: Number((base.lat + offset.lat).toFixed(6)),
    lng: Number((base.lng + offset.lng).toFixed(6)),
    isExact: false,
  }
}

export function buildGoogleMapsUrl(
  lat: number,
  lng: number,
  fallbackLocation?: string
): string {
  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    fallbackLocation || "Amman, Jordan"
  )}`
}