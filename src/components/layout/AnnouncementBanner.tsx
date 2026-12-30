"use client"

import { useCallback, useEffect, useState } from "react"
import { AlertTriangle, Megaphone, Sparkles, X } from "lucide-react"
import { useLanguage } from "@/lib/i18n"
import { fetchPlatformAnnouncement } from "@/lib/db"
import { useRealtimeSync } from "@/hooks/use-realtime-sync"
import { AnnouncementType, PlatformAnnouncement } from "@/types"

const styleByType: Record<AnnouncementType, string> = {
  info: "bg-emerald-900 text-emerald-50 border-emerald-800",
  warning: "bg-amber-100 text-amber-950 border-amber-200",
  campaign: "bg-[#9F1239] text-rose-50 border-rose-800",
}

export function AnnouncementBanner() {
  const { locale } = useLanguage()
  const [announcement, setAnnouncement] = useState<PlatformAnnouncement | null>(
    null
  )
  const [dismissedKey, setDismissedKey] = useState<string | null>(null)

  const loadAnnouncement = useCallback(async () => {
    try {
      const data = await fetchPlatformAnnouncement()
      setAnnouncement(data)
    } catch {
      // Non-blocking UI banner
    }
  }, [])

  useEffect(() => {
    loadAnnouncement()
    const handleUpdate = () => {
      setDismissedKey(null)
      loadAnnouncement()
    }
    window.addEventListener("faza:announcement-updated", handleUpdate)
    return () => {
      window.removeEventListener("faza:announcement-updated", handleUpdate)
    }
  }, [loadAnnouncement])

  // Real-time updates across all open sessions when admin broadcasts changes
  useRealtimeSync({
    tables: ["platform_settings"],
    debounceMs: 300,
    onChange: () => {
      setDismissedKey(null)
      loadAnnouncement()
    },
  })

  if (!announcement || !announcement.enabled) return null

  const text =
    locale === "ar"
      ? announcement.ar || announcement.en
      : announcement.en || announcement.ar

  if (!text.trim()) return null

  const currentKey = `${announcement.updatedAt ?? ""}:${text}`
  if (dismissedKey === currentKey) return null

  const Icon =
    announcement.type === "warning"
      ? AlertTriangle
      : announcement.type === "campaign"
        ? Sparkles
        : Megaphone

  return (
    <div
      role="status"
      className={`border-b px-4 py-2.5 text-xs sm:text-sm font-medium ${styleByType[announcement.type]}`}
    >
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Icon className="h-4 w-4 shrink-0" />
          <p className="leading-snug break-words">{text}</p>
        </div>

        <button
          type="button"
          onClick={() => setDismissedKey(currentKey)}
          aria-label={locale === "ar" ? "إغلاق الإعلان" : "Dismiss announcement"}
          className="p-1 rounded-md opacity-80 hover:opacity-100 transition-opacity shrink-0 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}