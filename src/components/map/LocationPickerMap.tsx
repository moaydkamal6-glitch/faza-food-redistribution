"use client"

import { useEffect, useRef, useState } from "react"
import type * as LeafletNS from "leaflet"
import "leaflet/dist/leaflet.css"
import { Crosshair, Loader2, MapPin, RotateCcw, Trash2 } from "lucide-react"
import { useLanguage } from "@/lib/i18n"
import {
  getGovernorateCoordinates,
  JORDAN_DEFAULT_CENTER,
} from "@/lib/jordan-coordinates"
import { Button } from "@/components/ui/button"

interface LocationPickerMapProps {
  locationText: string
  latitude: number | null
  longitude: number | null
  onChange: (coords: { lat: number; lng: number } | null) => void
}

const PICKER_PIN_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="48" viewBox="0 0 38 46" style="display:block;filter:drop-shadow(0 4px 6px rgba(15,23,42,0.45));cursor:grab;">
  <path d="M19 2C10.16 2 3 9.16 3 18c0 11.4 13.7 23.6 15.1 24.8a1.4 1.4 0 0 0 1.8 0C21.3 41.6 35 29.4 35 18 35 9.16 27.84 2 19 2z" fill="#9F1239" stroke="#ffffff" stroke-width="2.5"/>
  <circle cx="19" cy="17.5" r="6.5" fill="#ffffff"/>
  <circle cx="19" cy="17.5" r="3" fill="#065f46"/>
</svg>`

export function LocationPickerMap({
  locationText,
  latitude,
  longitude,
  onChange,
}: LocationPickerMapProps) {
  const { locale } = useLanguage()
  const isAr = locale === "ar"

  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<LeafletNS.Map | null>(null)
  const leafletRef = useRef<typeof LeafletNS | null>(null)
  const markerLayerRef = useRef<LeafletNS.LayerGroup | null>(null)
  const onChangeRef = useRef(onChange)

  const [mapReady, setMapReady] = useState(false)
  const [locating, setLocating] = useState(false)
  const [geoError, setGeoError] = useState<string | null>(null)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    let cancelled = false
    let resizeTimer: ReturnType<typeof setTimeout> | null = null

    async function initMap() {
      if (!containerRef.current || mapRef.current) return

      const leafletModule = await import("leaflet")
      const L = (leafletModule.default ?? leafletModule) as typeof LeafletNS

      if (cancelled || !containerRef.current) return

      const initialCenter =
        typeof latitude === "number" && typeof longitude === "number"
          ? { lat: latitude, lng: longitude }
          : locationText.trim()
          ? getGovernorateCoordinates(locationText)
          : JORDAN_DEFAULT_CENTER

      const initialZoom =
        typeof latitude === "number" && typeof longitude === "number" ? 14 : 11

      const map = L.map(containerRef.current, {
        center: [initialCenter.lat, initialCenter.lng],
        zoom: initialZoom,
        scrollWheelZoom: true,
      })

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map)

      const layerGroup = L.layerGroup().addTo(map)

      map.on("click", (event: LeafletNS.LeafletMouseEvent) => {
        setGeoError(null)
        const lat = Number(event.latlng.lat.toFixed(6))
        const lng = Number(event.latlng.lng.toFixed(6))
        onChangeRef.current({ lat, lng })
      })

      leafletRef.current = L
      mapRef.current = map
      markerLayerRef.current = layerGroup
      setMapReady(true)

      resizeTimer = setTimeout(() => {
        map.invalidateSize()
      }, 250)
    }

    initMap()

    return () => {
      cancelled = true
      if (resizeTimer) clearTimeout(resizeTimer)
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
        markerLayerRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (
      !mapReady ||
      !mapRef.current ||
      !leafletRef.current ||
      !markerLayerRef.current
    ) {
      return
    }

    const L = leafletRef.current
    const layer = markerLayerRef.current

    layer.clearLayers()

    if (
      typeof latitude === "number" &&
      typeof longitude === "number" &&
      Number.isFinite(latitude) &&
      Number.isFinite(longitude)
    ) {
      const icon = L.divIcon({
        className: "faza-picker-pin",
        html: PICKER_PIN_SVG,
        iconSize: [40, 48],
        iconAnchor: [20, 48],
      })

      const marker = L.marker([latitude, longitude], {
        icon,
        draggable: true,
      })

      marker.on("dragend", () => {
        const pos = marker.getLatLng()
        onChangeRef.current({
          lat: Number(pos.lat.toFixed(6)),
          lng: Number(pos.lng.toFixed(6)),
        })
      })

      marker.addTo(layer)
    }
  }, [mapReady, latitude, longitude])

  const handleUseMyLocation = () => {
    setGeoError(null)
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setGeoError(
        isAr
          ? "المتصفح لا يدعم تحديد الموقع التلقائي."
          : "Geolocation is not supported by this browser."
      )
      return
    }

    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(6))
        const lng = Number(position.coords.longitude.toFixed(6))
        onChange({ lat, lng })
        if (mapRef.current) {
          mapRef.current.setView([lat, lng], 15)
        }
        setLocating(false)
      },
      () => {
        setGeoError(
          isAr
            ? "تعذّر الوصول لموقعك. يمكنك الضغط مباشرة على الخريطة لتحديد الموقع."
            : "Could not access your location. Click directly on the map to drop a pin."
        )
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  const handleCenterOnGovernorate = () => {
    setGeoError(null)
    const center = locationText.trim()
      ? getGovernorateCoordinates(locationText)
      : JORDAN_DEFAULT_CENTER
    if (mapRef.current) {
      mapRef.current.setView([center.lat, center.lng], 12)
    }
  }

  const hasCoords =
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude)

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleUseMyLocation}
            disabled={locating}
            className="h-8 text-xs border-emerald-200 text-emerald-800 hover:bg-emerald-50"
          >
            {locating ? (
              <Loader2 className="h-3.5 w-3.5 me-1.5 animate-spin" />
            ) : (
              <Crosshair className="h-3.5 w-3.5 me-1.5" />
            )}
            {isAr ? "موقعي الحالي (GPS)" : "Use My GPS"}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCenterOnGovernorate}
            className="h-8 text-xs border-slate-200 text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5 me-1.5" />
            {isAr ? "توسيط على المحافظة" : "Center on Area"}
          </Button>
        </div>

        {hasCoords && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange(null)}
            className="h-8 text-xs text-rose-700 hover:text-rose-800 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5 me-1" />
            {isAr ? "مسح الدبوس" : "Clear Pin"}
          </Button>
        )}
      </div>

      {/* Forced LTR so Leaflet pin coordinates stay locked during zoom */}
      <div
        dir="ltr"
        className="relative z-0 isolate overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-left"
      >
        <div
          ref={containerRef}
          className="h-[220px] w-full"
          aria-label={
            isAr ? "اختر موقع الاستلام على الخريطة" : "Pick pickup location on map"
          }
        />
      </div>

      {geoError && (
        <p className="text-xs text-rose-600 font-medium">{geoError}</p>
      )}

      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
          {hasCoords
            ? isAr
              ? `تم تحديد الموقع بدقّة (${latitude}, ${longitude}) — يمكنك سحب الدبوس لتعديله`
              : `Exact pin set (${latitude}, ${longitude}) — drag pin to adjust`
            : isAr
            ? "اختياري: اضغط على الخريطة أو استخدم GPS لتحديد موقع الاستلام بدقّة."
            : "Optional: click on the map or use GPS to set an exact pickup pin."}
        </span>
      </div>
    </div>
  )
}