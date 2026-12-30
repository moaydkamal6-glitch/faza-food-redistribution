"use client"

import {
  AlertTriangle,
  BadgeCheck,
  Building2,
  Calendar,
  Flame,
  HandHeart,
  Loader2,
  MapPin,
  Package,
  Pencil,
  Scale,
  Tag,
  Trash2,
  UtensilsCrossed,
} from "lucide-react"
import { useLanguage } from "@/lib/i18n"
import { Donation, DonationStatus } from "@/types"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

export interface DonationCardProps {
  donation: Donation
  providerName?: string
  providerVerified?: boolean
  onEdit?: (donation: Donation) => void
  onDelete?: (donationId: string) => void
  onRequest?: (donation: Donation) => void
  hasRequested?: boolean
  isCharityView?: boolean
  isRequesting?: boolean
}

export function DonationCard({
  donation,
  providerName,
  providerVerified = false,
  onEdit,
  onDelete,
  onRequest,
  hasRequested = false,
  isCharityView = false,
  isRequesting = false,
}: DonationCardProps) {
  const { t, locale, getCategoryLabel, getStatusLabel } = useLanguage()

  const expiry = new Date(donation.expiryDate)
  const now = new Date()
  const isExpired =
    donation.status === DonationStatus.Expired || expiry <= now
  const hoursLeft = Math.max(
    0,
    Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60))
  )
  const isUrgent =
    !isExpired &&
    donation.status === DonationStatus.Active &&
    hoursLeft <= 48
  const formattedDate = expiry.toLocaleDateString(
    locale === "ar" ? "ar-JO" : "en-GB"
  )

  const getStatusBadge = () => {
    if (isExpired && donation.status !== DonationStatus.Completed) {
      return (
        <Badge className="bg-red-100/95 text-red-800 border-red-200 hover:bg-red-100 shadow-xs backdrop-blur-xs">
          {getStatusLabel("expired")}
        </Badge>
      )
    }

    switch (donation.status) {
      case DonationStatus.Active:
        return (
          <Badge className="bg-emerald-100/95 text-emerald-800 border-emerald-200 hover:bg-emerald-100 shadow-xs backdrop-blur-xs">
            {getStatusLabel("active")}
          </Badge>
        )
      case DonationStatus.Accepted:
        return (
          <Badge className="bg-amber-100/95 text-amber-800 border-amber-200 hover:bg-amber-100 shadow-xs backdrop-blur-xs">
            {getStatusLabel("accepted")}
          </Badge>
        )
      case DonationStatus.Completed:
        return (
          <Badge className="bg-slate-100/95 text-slate-700 border-slate-200 hover:bg-slate-100 shadow-xs backdrop-blur-xs">
            {getStatusLabel("completed")}
          </Badge>
        )
      default:
        return (
          <Badge className="bg-red-100/95 text-red-800 border-red-200 hover:bg-red-100 shadow-xs backdrop-blur-xs">
            {getStatusLabel(donation.status)}
          </Badge>
        )
    }
  }

  const canRequest =
    !isExpired && donation.status === DonationStatus.Active && !hasRequested
  const canEdit = donation.status === DonationStatus.Active && !isExpired

  return (
    <Card
      className={`group flex flex-col justify-between overflow-hidden rounded-2xl border bg-white transition-all hover:shadow-md ${
        isExpired && donation.status !== DonationStatus.Completed
          ? "border-red-200/80 bg-red-50/20 opacity-85"
          : isUrgent
            ? "border-amber-300 ring-1 ring-amber-200/60"
            : "border-slate-200"
      }`}
    >
      <div>
        {/* Photo Header or Warm Category Placeholder */}
        <div className="relative h-44 w-full overflow-hidden border-b border-slate-100">
          {donation.imageUrl ? (
            <img
              src={donation.imageUrl}
              alt={donation.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-emerald-50 via-amber-50/60 to-rose-50/40 flex flex-col items-center justify-center gap-1.5 text-emerald-800/45">
              <UtensilsCrossed className="h-10 w-10" />
              <span className="text-xs font-semibold">
                {getCategoryLabel(donation.category)}
              </span>
            </div>
          )}

          {/* Top Floating Badges */}
          <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900 bg-white/95 px-2.5 py-1 rounded-full border border-emerald-200/70 shadow-xs backdrop-blur-xs">
              <Tag className="h-3.5 w-3.5 text-emerald-700" />
              {getCategoryLabel(donation.category)}
            </div>
            {getStatusBadge()}
          </div>

          {/* FEFO Urgent Priority Pill */}
          {isUrgent && (
            <div className="absolute bottom-2.5 start-3 inline-flex items-center gap-1.5 rounded-full bg-amber-600/95 text-white px-2.5 py-1 text-[11px] font-bold shadow-sm backdrop-blur-xs">
              <Flame className="h-3.5 w-3.5 text-amber-100" />
              <span>
                {hoursLeft <= 24
                  ? locale === "ar"
                    ? `عاجل — متبقي ${hoursLeft} ساعة`
                    : `Urgent — ${hoursLeft}h left`
                  : locale === "ar"
                    ? "أولوية إنقاذ — ينتهي قريباً"
                    : "Rescue Priority — Expiring Soon"}
              </span>
            </div>
          )}
        </div>

        {/* Card Content */}
        <div className="p-5 pb-0">
          <h3 className="text-lg font-bold text-slate-900 line-clamp-1">
            {donation.title}
          </h3>
          <p className="text-sm text-slate-600 mt-1.5 line-clamp-2 min-h-[2.5rem] leading-relaxed">
            {donation.description}
          </p>

          <div className="mt-4 space-y-2 text-sm text-slate-600">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>
                <strong className="text-slate-800 font-semibold">
                  {t.donation.quantity}:
                </strong>{" "}
                {donation.quantity}
              </span>
            </div>

            {donation.estimatedWeightKg && (
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-[#9F1239] shrink-0" />
                <span>
                  <strong className="text-slate-800 font-semibold">
                    {t.donation.weight}:
                  </strong>{" "}
                  {donation.estimatedWeightKg} {t.common.kg}
                </span>
              </div>
            )}

            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-amber-600 shrink-0" />
              <span className="line-clamp-1">{donation.location}</span>
            </div>

            <div className="flex items-center gap-2">
              <Calendar
                className={`h-4 w-4 shrink-0 ${
                  isExpired
                    ? "text-red-600"
                    : isUrgent
                      ? "text-amber-600"
                      : "text-slate-500"
                }`}
              />
              <span
                className={
                  isExpired
                    ? "text-red-600 font-semibold"
                    : isUrgent
                      ? "text-amber-700 font-semibold"
                      : ""
                }
              >
                {isExpired
                  ? `${t.donation.expiredOn} ${formattedDate}`
                  : isUrgent
                    ? `${t.donation.expiresSoon} (${formattedDate})`
                    : `${t.donation.bestBefore} ${formattedDate}`}
              </span>
            </div>

            {providerName && (
              <div className="flex items-center gap-1.5 text-xs text-slate-500 pt-1">
                <Building2 className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {t.donation.providedBy} {providerName}
                </span>
                {providerVerified && (
                  <BadgeCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="p-5 pt-4 mt-4 border-t border-slate-100">
        {isCharityView ? (
          <div className="space-y-2">
            {isExpired && (
              <div className="flex items-center gap-1.5 text-xs text-red-600 font-semibold">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                {t.donation.cannotRequestExpired}
              </div>
            )}
            <Button
              onClick={() => onRequest?.(donation)}
              disabled={!canRequest || isRequesting}
              className={`w-full font-semibold ${
                canRequest
                  ? "bg-emerald-800 hover:bg-emerald-900 text-white"
                  : "bg-slate-100 text-slate-400 cursor-not-allowed"
              }`}
            >
              {isRequesting ? (
                <Loader2 className="me-2 h-4 w-4 animate-spin" />
              ) : (
                <HandHeart className="me-2 h-4 w-4" />
              )}
              {isExpired
                ? t.donation.expiredBtn
                : hasRequested
                  ? t.donation.requestedBtn
                  : donation.status !== DonationStatus.Active
                    ? t.donation.unavailableBtn
                    : t.donation.requestBtn}
            </Button>
          </div>
        ) : (
          (onEdit || onDelete) && (
            <div className="flex items-center gap-2">
              {onEdit && canEdit && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onEdit(donation)}
                  className="flex-1 border-slate-200 text-slate-700 hover:bg-slate-50"
                >
                  <Pencil className="me-1.5 h-3.5 w-3.5" />
                  {t.common.edit}
                </Button>
              )}
              {onDelete && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onDelete(donation.id)}
                  className="flex-1 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="me-1.5 h-3.5 w-3.5" />
                  {t.common.delete}
                </Button>
              )}
            </div>
          )
        )}
      </div>
    </Card>
  )
}