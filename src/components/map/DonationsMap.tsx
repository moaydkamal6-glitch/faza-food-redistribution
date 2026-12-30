"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import type * as LeafletNS from "leaflet"
import "leaflet/dist/leaflet.css"
import {
  Clock,
  ExternalLink,
  Flame,
  HandHeart,
  MapPin,
  Navigation,
  Scale,
  ShieldCheck,
  Store,
} from "lucide-react"
import { useLanguage } from "@/lib/i18n"
import {
  buildGoogleMapsUrl,
  JORDAN_MAP_CENTER,
  resolveDonationCoordinates,
} from "@/lib/jordan-coordinates"
import { Donation, OrganisationSummary } from "@/types"
import { Button } from "@/components/ui/button"

interface DonationsMapProps {
  donations: Donation[]
  organisations?: Record<string, OrganisationSummary>
  requestedDonationIds?: Set<string>
  requestingId?: string | null
  onRequestDonation?: (donation: Donation) => void
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

function isUrgentDonation(expiryDate: string | Date): boolean {
  const diffMs = new Date(expiryDate).getTime() - Date.now()
  return diffMs > 0 && diffMs <= 48 * 60 * 60 * 1000
}

function buildPinSvg(urgent: boolean, selected: boolean): string {
  const fill = urgent ? "#9F1239" : "#065f46"
  const stroke = selected ? "#f59e0b" : "#ffffff"
  const strokeWidth = selected ? "3" : "2.2"
  const width = selected ? 44 : 38
  const height = selected ? 54 : 46

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 38 46" style="display:block;filter:drop-shadow(0 4px 6px rgba(15,23,42,0.42));cursor:pointer;">
    <path d="M19 2C10.16 2 3 9.16 3 18c0 11.4 13.7 23.6 15.1 24.8a1.4 1.4 0 0 0 1.8 0C21.3 41.6 35 29.4 35 18 35 9.16 27.84 2 19 2z" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"/>
    <circle cx="19" cy="17.5" r="6.5" fill="#ffffff"/>
    ${
      urgent
        ? `<text x="19" y="21.5" text-anchor="middle" fill="#9F1239" font-size="11" font-weight="900" font-family="sans-serif">!</text>`
        : `<circle cx="19" cy="17.5" r="3" fill="${fill}"/>`
    }
  </svg>`
}

export function DonationsMap({
  donations,
  organisations = {},
  requestedDonationIds,
  requestingId,
  onRequestDonation,
}: DonationsMapProps) {
  const { locale } = useLanguage()
  const isAr = locale === "ar"

  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<LeafletNS.Map | null>(null)
  const leafletRef = useRef<typeof LeafletNS | null>(null)
  const markersLayerRef = useRef<LeafletNS.LayerGroup | null>(null)
  const lastBoundsKeyRef = useRef<string>("")

  const [mapReady, setMapReady] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const mappedDonations = useMemo(() => {
    return donations.map((donation) => {
      const coords = resolveDonationCoordinates(
        donation.location,
        donation.latitude,
        donation.longitude,
        donation.id
      )
      return {
        donation,
        coords,
        urgent: isUrgentDonation(donation.expiryDate),
      }
    })
  }, [donations])

  const activeSelectedId = useMemo(() => {
    if (selectedId && mappedDonations.some((m) => m.donation.id === selectedId)) {
      return selectedId
    }
    return mappedDonations[0]?.donation.id ?? null
  }, [selectedId, mappedDonations])

  const selectedItem = useMemo(() => {
    return (
      mappedDonations.find((m) => m.donation.id === activeSelectedId) ?? null
    )
  }, [mappedDonations, activeSelectedId])

  useEffect(() => {
    let cancelled = false

    async function initMap() {
      if (!mapContainerRef.current || mapRef.current) return

      const leafletModule = await import("leaflet")
      const L = (leafletModule.default ?? leafletModule) as typeof LeafletNS

      if (cancelled || !mapContainerRef.current) return

      const map = L.map(mapContainerRef.current, {
        center: [JORDAN_MAP_CENTER.lat, JORDAN_MAP_CENTER.lng],
        zoom: 7,
        scrollWheelZoom: true,
      })

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map)

      const layerGroup = L.layerGroup().addTo(map)

      leafletRef.current = L
      mapRef.current = map
      markersLayerRef.current = layerGroup
      setMapReady(true)
    }

    initMap()

    return () => {
      cancelled = true
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
        markersLayerRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (
      !mapReady ||
      !mapRef.current ||
      !leafletRef.current ||
      !markersLayerRef.current
    ) {
      return
    }

    const L = leafletRef.current
    const map = mapRef.current
    const layer = markersLayerRef.current

    layer.clearLayers()

    if (mappedDonations.length === 0) {
      if (lastBoundsKeyRef.current !== "empty") {
        map.setView([JORDAN_MAP_CENTER.lat, JORDAN_MAP_CENTER.lng], 7)
        lastBoundsKeyRef.current = "empty"
      }
      return
    }

    const bounds: [number, number][] = []

    mappedDonations.forEach(({ donation, coords, urgent }) => {
      const isSelected = donation.id === activeSelectedId
      const width = isSelected ? 44 : 38
      const height = isSelected ? 54 : 46

      const icon = L.divIcon({
        className: "faza-map-pin",
        html: buildPinSvg(urgent, isSelected),
        iconSize: [width, height],
        iconAnchor: [width / 2, height],
        tooltipAnchor: [0, -height + 6],
      })

      const marker = L.marker([coords.lat, coords.lng], {
        icon,
        zIndexOffset: isSelected ? 500 : urgent ? 200 : 0,
      })

      marker.bindTooltip(
        `<div dir="${isAr ? "rtl" : "ltr"}" style="font-weight:700;font-size:12px;">${escapeHtml(
          donation.title
        )}</div><div dir="${isAr ? "rtl" : "ltr"}" style="font-size:11px;color:#475569;">${escapeHtml(
          donation.location
        )} • ${donation.estimatedWeightKg} kg</div>`,
        { direction: "top" }
      )

      marker.on("click", () => {
        setSelectedId(donation.id)
      })

      marker.addTo(layer)
      bounds.push([coords.lat, coords.lng])
    })

    const boundsKey = mappedDonations
      .map((m) => `${m.donation.id}:${m.coords.lat}:${m.coords.lng}`)
      .join("|")

    if (boundsKey !== lastBoundsKeyRef.current) {
      lastBoundsKeyRef.current = boundsKey
      if (bounds.length === 1) {
        map.setView(bounds[0], 13)
      } else {
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 })
      }
    }
  }, [mapReady, mappedDonations, activeSelectedId, isAr])

  const selectedOrg = selectedItem
    ? organisations[selectedItem.donation.providerId]
    : undefined
  const isAlreadyRequested = selectedItem
    ? Boolean(requestedDonationIds?.has(selectedItem.donation.id))
    : false
  const isSubmitting = selectedItem
    ? requestingId === selectedItem.donation.id
    : false

  return (
    <div className="space-y-4">
      {/* Legend Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
            <span className="h-3 w-3 rounded-full bg-[#9F1239] ring-2 ring-white shadow-xs" />
            {isAr ? "عاجل (أقل من 48 ساعة)" : "Urgent (< 48h)"}
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
            <span className="h-3 w-3 rounded-full bg-emerald-800 ring-2 ring-white shadow-xs" />
            {isAr ? "متاح الآن" : "Available Now"}
          </span>
        </div>
        <span className="text-slate-500">
          {isAr
            ? `${donations.length} تبرّع معروض على الخريطة — اضغط على أي دبوس للتفاصيل`
            : `${donations.length} donations shown — click any pin for details`}
        </span>
      </div>

      {/* Interactive Map Container (forced LTR so Leaflet pin coordinates stay locked during zoom) */}
      <div
        dir="ltr"
        className="relative z-0 isolate overflow-hidden rounded-2xl border border-slate-200 shadow-xs bg-slate-100 text-left"
      >
        <div
          ref={mapContainerRef}
          className="h-[380px] sm:h-[440px] w-full"
          aria-label={isAr ? "خريطة التبرعات في الأردن" : "Jordan Donations Map"}
        />
      </div>

      {/* Selected Donation Detail Strip */}
      {selectedItem ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row gap-4 justify-between">
            <div className="flex gap-3.5 min-w-0">
              {selectedItem.donation.imageUrl ? (
                <img
                  src={selectedItem.donation.imageUrl}
                  alt={selectedItem.donation.title}
                  className="h-20 w-20 rounded-xl object-cover border border-slate-200 shrink-0"
                />
              ) : (
                <div className="h-20 w-20 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                  <MapPin className="h-7 w-7 text-emerald-700" />
                </div>
              )}

              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900 truncate">
                    {selectedItem.donation.title}
                  </h3>
                  {selectedItem.urgent && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 text-[#9F1239] px-2.5 py-0.5 text-[11px] font-bold">
                      <Flame className="h-3 w-3" />
                      {isAr ? "عاجل" : "Urgent"}
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      selectedItem.coords.isExact
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        : "bg-amber-50 text-amber-800 border border-amber-200"
                    }`}
                  >
                    <Navigation className="h-3 w-3" />
                    {selectedItem.coords.isExact
                      ? isAr
                        ? "موقع دقيق GPS"
                        : "Exact GPS Pin"
                      : isAr
                      ? "موقع تقريبي حسب المحافظة"
                      : "Approx. Governorate Pin"}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-emerald-700" />
                    {selectedItem.donation.location}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Scale className="h-3.5 w-3.5 text-[#9F1239]" />
                    {selectedItem.donation.quantity} (
                    {selectedItem.donation.estimatedWeightKg}{" "}
                    {isAr ? "كغم" : "kg"})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-amber-700" />
                    {new Date(selectedItem.donation.expiryDate).toLocaleDateString(
                      isAr ? "ar-JO" : "en-US",
                      { day: "numeric", month: "short", year: "numeric" }
                    )}
                  </span>
                </div>

                {selectedOrg && (
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Store className="h-3.5 w-3.5 text-slate-400" />
                    <span className="font-medium text-slate-700">
                      {selectedOrg.organisation}
                    </span>
                    {selectedOrg.isVerified && (
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-row sm:flex-col gap-2 shrink-0 justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const url = buildGoogleMapsUrl(
                    selectedItem.coords.lat,
                    selectedItem.coords.lng,
                    selectedItem.donation.location
                  )
                  window.open(url, "_blank", "noopener,noreferrer")
                }}
                className="border-slate-300 text-slate-700 hover:bg-slate-50"
              >
                <ExternalLink className="h-4 w-4 me-1.5" />
                {isAr ? "خرائط جوجل" : "Google Maps"}
              </Button>

              {onRequestDonation && (
                <Button
                  type="button"
                  size="sm"
                  disabled={isAlreadyRequested || isSubmitting}
                  onClick={() => onRequestDonation(selectedItem.donation)}
                  className="bg-emerald-800 hover:bg-emerald-900 text-white font-semibold"
                >
                  <HandHeart className="h-4 w-4 me-1.5" />
                  {isAlreadyRequested
                    ? isAr
                      ? "تم تقديم الطلب"
                      : "Requested"
                    : isSubmitting
                    ? isAr
                      ? "جارٍ الإرسال..."
                      : "Submitting..."
                    : isAr
                    ? "طلب الاستلام"
                    : "Request Pickup"}
                </Button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
          {isAr
            ? "لا توجد تبرعات متاحة حالياً لعرضها على الخريطة."
            : "No available donations to display on the map right now."}
        </div>
      )}
    </div>
  )
}