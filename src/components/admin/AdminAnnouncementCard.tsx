"use client"

import { useEffect, useState } from "react"
import {
  AlertTriangle,
  Loader2,
  Megaphone,
  Save,
  Sparkles,
} from "lucide-react"
import { toast } from "sonner"
import { useLanguage } from "@/lib/i18n"
import { updatePlatformAnnouncementAdmin } from "@/lib/db"
import { AnnouncementType, PlatformAnnouncement } from "@/types"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface AdminAnnouncementCardProps {
  initialAnnouncement: PlatformAnnouncement
  onSaved: () => Promise<void>
}

const previewStyles: Record<AnnouncementType, string> = {
  info: "bg-emerald-900 text-emerald-50 border-emerald-800",
  warning: "bg-amber-100 text-amber-950 border-amber-200",
  campaign: "bg-[#9F1239] text-rose-50 border-rose-800",
}

export function AdminAnnouncementCard({
  initialAnnouncement,
  onSaved,
}: AdminAnnouncementCardProps) {
  const { locale } = useLanguage()

  const [enabled, setEnabled] = useState(initialAnnouncement.enabled)
  const [ar, setAr] = useState(initialAnnouncement.ar)
  const [en, setEn] = useState(initialAnnouncement.en)
  const [type, setType] = useState<AnnouncementType>(initialAnnouncement.type)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    setEnabled(initialAnnouncement.enabled)
    setAr(initialAnnouncement.ar)
    setEn(initialAnnouncement.en)
    setType(initialAnnouncement.type)
  }, [initialAnnouncement])

  const typeLabels: Record<AnnouncementType, string> = {
    info:
      locale === "ar"
        ? "إعلان عام (أخضر فزعة)"
        : "General Info (Emerald)",
    campaign:
      locale === "ar"
        ? "حملة خيرية / موسمية (قرمزي)"
        : "Seasonal Campaign (Crimson)",
    warning:
      locale === "ar"
        ? "تنبيه هام (عنبري)"
        : "Important Notice (Amber)",
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()

    if (enabled && !ar.trim() && !en.trim()) {
      toast.error(
        locale === "ar"
          ? "يرجى كتابة نص الإعلان قبل تفعيل الشريط."
          : "Please enter an announcement message before enabling the banner."
      )
      return
    }

    try {
      setIsSaving(true)
      await updatePlatformAnnouncementAdmin({
        enabled,
        ar: ar.trim(),
        en: en.trim(),
        type,
      })
      toast.success(
        locale === "ar"
          ? enabled
            ? "تم نشر شريط الإعلان وتفعيله لجميع زوار المنصة."
            : "تم حفظ الإعدادات وإخفاء شريط الإعلان."
          : enabled
            ? "Announcement banner published across the platform."
            : "Settings saved and announcement banner hidden."
      )
      await onSaved()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save")
    } finally {
      setIsSaving(false)
    }
  }

  const previewText =
    locale === "ar"
      ? ar.trim() || en.trim() || "معاينة نص الإعلان ستظهر هنا..."
      : en.trim() || ar.trim() || "Announcement preview will appear here..."

  const PreviewIcon =
    type === "warning"
      ? AlertTriangle
      : type === "campaign"
        ? Sparkles
        : Megaphone

  return (
    <Card className="p-6 rounded-2xl border-slate-200 bg-white space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
            <Megaphone className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {locale === "ar"
                ? "شريط الإعلان الديناميكي للمنصة"
                : "Platform-Wide Announcement Banner"}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500">
              {locale === "ar"
                ? "اعرض تنبيهاً أو حملة موسمية أعلى كل صفحات فزعة فورياً بدون أي تعديل برمجي."
                : "Broadcast seasonal campaigns or important alerts across all pages instantly."}
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          onClick={() => setEnabled((prev) => !prev)}
          className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer w-fit ${
            enabled
              ? "bg-emerald-50 border-emerald-300 text-emerald-900"
              : "bg-slate-50 border-slate-200 text-slate-600"
          }`}
        >
          <span
            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
              enabled ? "bg-emerald-700" : "bg-slate-300"
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                enabled
                  ? locale === "ar"
                    ? "-translate-x-4.5"
                    : "translate-x-4.5"
                  : locale === "ar"
                    ? "-translate-x-1"
                    : "translate-x-1"
              }`}
            />
          </span>
          <span>
            {enabled
              ? locale === "ar"
                ? "مفعّل وظاهر للزوار"
                : "Live & Visible"
              : locale === "ar"
                ? "مخفي حالياً"
                : "Hidden"}
          </span>
        </button>
      </div>

      {/* Live Preview */}
      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-slate-500">
          {locale === "ar" ? "معاينة فورية للشريط:" : "Live Banner Preview:"}
        </p>
        <div
          className={`rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium flex items-center gap-2.5 ${previewStyles[type]} ${
            !enabled ? "opacity-55" : ""
          }`}
        >
          <PreviewIcon className="h-4 w-4 shrink-0" />
          <span className="leading-snug">{previewText}</span>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <div className="max-w-xs">
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            {locale === "ar" ? "نمط ولون الإعلان" : "Banner Style"}
          </label>
          <Select
            value={type}
            onValueChange={(value) => {
              if (
                value === "info" ||
                value === "warning" ||
                value === "campaign"
              ) {
                setType(value)
              }
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue>{typeLabels[type]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="info">{typeLabels.info}</SelectItem>
                <SelectItem value="campaign">{typeLabels.campaign}</SelectItem>
                <SelectItem value="warning">{typeLabels.warning}</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              {locale === "ar" ? "النص بالعربية" : "Arabic Text"}
            </label>
            <Textarea
              dir="rtl"
              rows={3}
              value={ar}
              onChange={(e) => setAr(e.target.value)}
              placeholder="مثال: انطلقت حملة فزعة الخير — شارك فائض طعامك اليوم مع الجمعيات الموثّقة في محافظتك."
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              {locale === "ar" ? "النص بالإنجليزية" : "English Text"}
            </label>
            <Textarea
              dir="ltr"
              rows={3}
              value={en}
              onChange={(e) => setEn(e.target.value)}
              placeholder="e.g., Faz'a Seasonal Food Drive is live — share surplus meals with verified local charities."
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <Button
            type="submit"
            disabled={isSaving}
            className="bg-emerald-800 hover:bg-emerald-900 text-white font-semibold"
          >
            {isSaving ? (
              <Loader2 className="me-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="me-2 h-4 w-4" />
            )}
            {locale === "ar" ? "حفظ وتطبيق الإعلان" : "Save & Apply Banner"}
          </Button>
        </div>
      </form>
    </Card>
  )
}