"use client"

import { useEffect, useRef, useState } from "react"
import dynamic from "next/dynamic"
import { ImagePlus, Loader2, Trash2 } from "lucide-react"
import { JORDAN_GOVERNORATES, useLanguage } from "@/lib/i18n"
import { donationSchema, FOOD_CATEGORIES } from "@/lib/schemas"
import {
  deleteDonationImageByUrl,
  uploadDonationImage,
  validateImageFile,
} from "@/lib/db"
import { Donation, DonationStatus } from "@/types"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  SelectGroup,
} from "@/components/ui/select"

const LocationPickerMap = dynamic(
  () =>
    import("@/components/map/LocationPickerMap").then(
      (mod) => mod.LocationPickerMap
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-[210px] w-full rounded-xl border border-slate-200 bg-slate-100 animate-pulse" />
    ),
  }
)

export interface DonationFormDialogProps {
  isOpen: boolean
  onClose: () => void
  onSave: (donation: Donation) => void | Promise<void>
  providerId: string
  initialDonation?: Donation | null
}

function formatDateInput(date: Date | string): string {
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 2)
    return tomorrow.toISOString().split("T")[0]
  }
  return d.toISOString().split("T")[0]
}

export function DonationFormDialog({
  isOpen,
  onClose,
  onSave,
  providerId,
  initialDonation,
}: DonationFormDialogProps) {
  const { t, locale, getCategoryLabel } = useLanguage()
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [category, setCategory] = useState<string>("baked goods")
  const [quantity, setQuantity] = useState("")
  const [estimatedWeightKg, setEstimatedWeightKg] = useState("5")
  const [governorate, setGovernorate] = useState("Amman")
  const [areaDetails, setAreaDetails] = useState("")
  const [latitude, setLatitude] = useState<number | null>(null)
  const [longitude, setLongitude] = useState<number | null>(null)
  const [expiryDate, setExpiryDate] = useState("")
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (isOpen) {
      if (initialDonation) {
        setTitle(initialDonation.title)
        setDescription(initialDonation.description)
        setCategory(initialDonation.category || "baked goods")
        setQuantity(initialDonation.quantity)
        setEstimatedWeightKg(String(initialDonation.estimatedWeightKg ?? 5))
        setLatitude(initialDonation.latitude ?? null)
        setLongitude(initialDonation.longitude ?? null)
        setExistingImageUrl(initialDonation.imageUrl ?? null)
        setPreviewUrl(initialDonation.imageUrl ?? null)
        setSelectedFile(null)

        const matchedGov = JORDAN_GOVERNORATES.find(
          (g) =>
            initialDonation.location.includes(g.ar) ||
            initialDonation.location
              .toLowerCase()
              .includes(g.en.toLowerCase()) ||
            initialDonation.location
              .toLowerCase()
              .includes(g.value.toLowerCase())
        )
        if (matchedGov) {
          setGovernorate(matchedGov.value)
          const cleaned = initialDonation.location
            .replace(matchedGov.ar, "")
            .replace(matchedGov.en, "")
            .replace(matchedGov.value, "")
            .replace(/^[\s—-]+/, "")
            .trim()
          setAreaDetails(cleaned)
        } else {
          setGovernorate("Amman")
          setAreaDetails(initialDonation.location)
        }

        setExpiryDate(formatDateInput(initialDonation.expiryDate))
      } else {
        const defaultDate = new Date()
        defaultDate.setDate(defaultDate.getDate() + 2)
        setTitle("")
        setDescription("")
        setCategory("baked goods")
        setQuantity("")
        setEstimatedWeightKg("5")
        setGovernorate("Amman")
        setAreaDetails("")
        setLatitude(null)
        setLongitude(null)
        setExpiryDate(formatDateInput(defaultDate))
        setSelectedFile(null)
        setPreviewUrl(null)
        setExistingImageUrl(null)
      }
      setError(null)
    }
  }, [isOpen, initialDonation])

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  const selectedGovObj =
    JORDAN_GOVERNORATES.find((g) => g.value === governorate) ||
    JORDAN_GOVERNORATES[0]

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const validationError = validateImageFile(file, locale)
    if (validationError) {
      setError(validationError)
      e.target.value = ""
      return
    }

    setError(null)
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl)
    }
    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const handleRemoveImage = () => {
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl)
    }
    setSelectedFile(null)
    setPreviewUrl(null)
    setExistingImageUrl(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const govLabel = locale === "ar" ? selectedGovObj.ar : selectedGovObj.en
    const fullLocation = areaDetails.trim()
      ? `${govLabel} — ${areaDetails.trim()}`
      : govLabel

    const parsed = donationSchema.safeParse({
      title,
      description,
      category,
      quantity,
      estimatedWeightKg,
      location: fullLocation,
      expiryDate,
    })

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || t.auth.genericError)
      return
    }

    const expiryIso = new Date(`${parsed.data.expiryDate}T23:59:59`)
    if (expiryIso <= new Date()) {
      setError(
        locale === "ar"
          ? "تاريخ انتهاء الصلاحية يجب أن يكون في المستقبل."
          : "Expiry date must be in the future."
      )
      return
    }

    try {
      setIsSaving(true)
      let finalImageUrl: string | null = existingImageUrl
      const oldImageToCleanup = initialDonation?.imageUrl ?? null

      if (selectedFile) {
        finalImageUrl = await uploadDonationImage(selectedFile, providerId)
      }

      const donation: Donation = {
        id: initialDonation ? initialDonation.id : "",
        title: parsed.data.title,
        description: parsed.data.description,
        category: parsed.data.category,
        quantity: parsed.data.quantity,
        estimatedWeightKg: parsed.data.estimatedWeightKg,
        location: parsed.data.location,
        latitude,
        longitude,
        imageUrl: finalImageUrl,
        expiryDate: expiryIso.toISOString(),
        status: initialDonation ? initialDonation.status : DonationStatus.Active,
        providerId: initialDonation ? initialDonation.providerId : providerId,
      }

      await onSave(donation)

      if (oldImageToCleanup && oldImageToCleanup !== finalImageUrl) {
        await deleteDonationImageByUrl(oldImageToCleanup)
      }

      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.genericError)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isSaving && onClose()}>
      <DialogContent className="sm:max-w-xl bg-white max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-slate-900 text-start">
            {initialDonation ? t.donation.editTitle : t.donation.createTitle}
          </DialogTitle>
          <DialogDescription className="text-start">
            {initialDonation ? t.donation.editDesc : t.donation.createDesc}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 mt-1">
          {/* Food Photo Upload */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              {locale === "ar"
                ? "صورة الطعام (اختياري)"
                : "Food Photo (Optional)"}
            </label>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />

            {previewUrl ? (
              <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                <img
                  src={previewUrl}
                  alt={title || "Food preview"}
                  className="h-44 w-full object-cover"
                />
                <div className="absolute bottom-2.5 inset-x-2.5 flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => fileInputRef.current?.click()}
                    className="bg-white/95 hover:bg-white text-slate-800 shadow-xs text-xs h-8"
                  >
                    <ImagePlus className="me-1.5 h-3.5 w-3.5 text-emerald-700" />
                    {locale === "ar" ? "تغيير الصورة" : "Change"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={handleRemoveImage}
                    className="bg-red-600/95 hover:bg-red-700 text-white shadow-xs text-xs h-8"
                  >
                    <Trash2 className="me-1 h-3.5 w-3.5" />
                    {locale === "ar" ? "إزالة" : "Remove"}
                  </Button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-32 rounded-xl border-2 border-dashed border-slate-300 hover:border-emerald-600 hover:bg-emerald-50/40 transition-colors flex flex-col items-center justify-center gap-1.5 text-slate-500 cursor-pointer"
              >
                <div className="h-10 w-10 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <ImagePlus className="h-5 w-5" />
                </div>
                <span className="text-sm font-semibold text-slate-700">
                  {locale === "ar"
                    ? "اضغط لرفع صورة واضحة للطعام"
                    : "Click to upload a clear food photo"}
                </span>
                <span className="text-xs text-slate-400">
                  JPG, PNG, WebP —{" "}
                  {locale === "ar" ? "بحد أقصى 5MB" : "Max 5MB"}
                </span>
              </button>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              {t.donation.titleLabel}
            </label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.donation.titlePlaceholder}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              {t.donation.descLabel}
            </label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.donation.descPlaceholder}
              rows={3}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                {t.donation.categoryLabel}
              </label>
              <Select
                value={category}
                onValueChange={(value) => {
                  if (value) setCategory(String(value))
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>{getCategoryLabel(category)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {FOOD_CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {getCategoryLabel(cat)}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                {t.donation.expiryLabel}
              </label>
              <Input
                type="date"
                dir="ltr"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                {t.donation.quantityLabel}
              </label>
              <Input
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder={t.donation.quantityPlaceholder}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                {t.donation.weightLabel}
              </label>
              <Input
                type="number"
                dir="ltr"
                min="0.5"
                max="10000"
                step="0.5"
                value={estimatedWeightKg}
                onChange={(e) => setEstimatedWeightKg(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                {locale === "ar" ? "المحافظة" : "Governorate"}
              </label>
              <Select
                value={governorate}
                onValueChange={(value) => {
                  if (value) setGovernorate(String(value))
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>
                    {locale === "ar" ? selectedGovObj.ar : selectedGovObj.en}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {JORDAN_GOVERNORATES.map((gov) => (
                      <SelectItem key={gov.value} value={gov.value}>
                        {locale === "ar" ? gov.ar : gov.en}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                {locale === "ar"
                  ? "المنطقة / العنوان التفصيلي"
                  : "Area / Street"}
              </label>
              <Input
                value={areaDetails}
                onChange={(e) => setAreaDetails(e.target.value)}
                placeholder={
                  locale === "ar"
                    ? "مثال: الصويفية، شارع الوكالات"
                    : "e.g., Sweifieh, Wakalat St"
                }
              />
            </div>
          </div>

          {/* Interactive Map Location Picker */}
          <div className="pt-1">
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              {locale === "ar"
                ? "تحديد موقع الاستلام على الخريطة (اختياري)"
                : "Pin Exact Pickup Location (Optional)"}
            </label>
            {isOpen && (
              <LocationPickerMap
                key={initialDonation?.id ?? "new-donation-map"}
                locationText={`${selectedGovObj.en} ${areaDetails}`}
                latitude={latitude}
                longitude={longitude}
                onChange={(coords) => {
                  setLatitude(coords ? coords.lat : null)
                  setLongitude(coords ? coords.lng : null)
                }}
              />
            )}
          </div>

          <DialogFooter className="pt-2 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSaving}
            >
              {t.common.cancel}
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              className="bg-emerald-800 hover:bg-emerald-900 text-white font-semibold"
            >
              {isSaving && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
              {initialDonation
                ? t.donation.saveChangesBtn
                : t.donation.publishBtn}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}