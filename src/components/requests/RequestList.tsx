"use client"

import { useState } from "react"
import {
  BadgeCheck,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Inbox,
  KeyRound,
  Loader2,
  MapPin,
  Package,
  RotateCcw,
  XCircle,
} from "lucide-react"
import { useLanguage } from "@/lib/i18n"
import { pickupCodeSchema } from "@/lib/schemas"
import { Donation, DonationRequest, RequestStatus } from "@/types"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export interface RequestActor {
  id: string
  name: string
  organisation?: string
  isVerified?: boolean
}

export interface RequestListProps {
  requests: DonationRequest[]
  donationsMap?: Record<string, Donation>
  usersMap?: Record<string, RequestActor>
  onAccept?: (requestId: string) => void | Promise<void>
  onReject?: (requestId: string) => void | Promise<void>
  onComplete?: (requestId: string, pickupCode?: string) => void | Promise<void>
  onRelease?: (requestId: string) => void | Promise<void>
  isCharityView?: boolean
  emptyMessage?: string
}

const statusStyles: Record<RequestStatus, string> = {
  [RequestStatus.Pending]: "bg-amber-100 text-amber-800 border-amber-200",
  [RequestStatus.Accepted]: "bg-emerald-100 text-emerald-800 border-emerald-200",
  [RequestStatus.Rejected]: "bg-red-100 text-red-800 border-red-200",
  [RequestStatus.Completed]: "bg-slate-100 text-slate-700 border-slate-200",
  [RequestStatus.Expired]: "bg-rose-50 text-rose-700 border-rose-200",
}

export function RequestList({
  requests,
  donationsMap = {},
  usersMap = {},
  onAccept,
  onReject,
  onComplete,
  onRelease,
  isCharityView = false,
  emptyMessage,
}: RequestListProps) {
  const { t, locale, getStatusLabel } = useLanguage()

  const [codeInputs, setCodeInputs] = useState<Record<string, string>>({})
  const [codeErrors, setCodeErrors] = useState<Record<string, string>>({})
  const [busyId, setBusyId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 text-center rounded-2xl border border-dashed border-slate-300 bg-white">
        <Inbox className="h-10 w-10 text-slate-400 mb-3" />
        <p className="text-sm font-medium text-slate-600">
          {emptyMessage || t.request.empty}
        </p>
      </div>
    )
  }

  const handleCopyCode = async (requestId: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code)
      setCopiedId(requestId)
      setTimeout(() => setCopiedId(null), 2000)
    } catch {
      // Ignore clipboard failures
    }
  }

  const handleAction = async (
    requestId: string,
    fn?: () => void | Promise<void>
  ) => {
    if (!fn) return
    try {
      setBusyId(requestId)
      await fn()
    } finally {
      setBusyId(null)
    }
  }

  const handleCompleteSubmit = async (requestId: string) => {
    if (!onComplete) return
    const rawCode = (codeInputs[requestId] || "").trim().toUpperCase()
    const parsed = pickupCodeSchema.safeParse({ pickupCode: rawCode })

    if (!parsed.success) {
      setCodeErrors((prev) => ({
        ...prev,
        [requestId]: parsed.error.issues[0]?.message || t.request.invalidCode,
      }))
      return
    }

    setCodeErrors((prev) => ({ ...prev, [requestId]: "" }))
    try {
      setBusyId(requestId)
      await onComplete(requestId, parsed.data.pickupCode)
    } catch (err) {
      setCodeErrors((prev) => ({
        ...prev,
        [requestId]:
          err instanceof Error && err.message.toLowerCase().includes("invalid")
            ? t.request.invalidCode
            : err instanceof Error
              ? err.message
              : t.request.invalidCode,
      }))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-3.5">
      {requests.map((request) => {
        const donation = donationsMap[request.donationId]
        const requester = usersMap[request.requesterId]
        const createdDate = new Date(request.createdAt).toLocaleDateString(
          locale === "ar" ? "ar-JO" : "en-GB"
        )
        const isBusy = busyId === request.id

        return (
          <div
            key={request.id}
            className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-bold text-slate-900">
                    {donation ? donation.title : t.common.unknown}
                  </h4>
                  <Badge className={statusStyles[request.status]}>
                    {getStatusLabel(request.status)}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                  {donation && (
                    <>
                      <span className="flex items-center gap-1">
                        <Package className="h-3.5 w-3.5 text-emerald-700" />
                        {donation.quantity}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-amber-600" />
                        {donation.location}
                      </span>
                    </>
                  )}
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {t.request.requestedOn}: {createdDate}
                  </span>
                </div>

                {requester && (
                  <p className="text-xs text-slate-600 flex items-center gap-1">
                    <span>{t.request.requestedBy}:</span>
                    <span className="font-semibold text-slate-800">
                      {requester.organisation || requester.name}
                    </span>
                    {requester.isVerified && (
                      <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />
                    )}
                  </p>
                )}
              </div>

              {/* Provider Pending Actions */}
              {!isCharityView && request.status === RequestStatus.Pending && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {onAccept && (
                    <Button
                      size="sm"
                      disabled={isBusy}
                      onClick={() =>
                        handleAction(request.id, () => onAccept(request.id))
                      }
                      className="bg-emerald-800 hover:bg-emerald-900 text-white font-semibold"
                    >
                      {isBusy ? (
                        <Loader2 className="me-1.5 h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="me-1.5 h-3.5 w-3.5" />
                      )}
                      {t.request.acceptBtn}
                    </Button>
                  )}

                  {onReject && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isBusy}
                      onClick={() =>
                        handleAction(request.id, () => onReject(request.id))
                      }
                      className="border-red-200 text-red-600 hover:bg-red-50"
                    >
                      <XCircle className="me-1.5 h-3.5 w-3.5" />
                      {t.request.rejectBtn}
                    </Button>
                  )}
                </div>
              )}

              {/* Admin-only quick release when no pickup input is shown */}
              {!isCharityView &&
                !onComplete &&
                onRelease &&
                request.status === RequestStatus.Accepted && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isBusy}
                    onClick={() =>
                      handleAction(request.id, () => onRelease(request.id))
                    }
                    className="border-amber-300 text-amber-800 hover:bg-amber-50 shrink-0"
                  >
                    {isBusy ? (
                      <Loader2 className="me-1.5 h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RotateCcw className="me-1.5 h-3.5 w-3.5" />
                    )}
                    {locale === "ar" ? "فك الحجز العالق" : "Release Reservation"}
                  </Button>
                )}
            </div>

            {/* Charity View: Prominent 6-char Pickup Code when Accepted */}
            {isCharityView &&
              request.status === RequestStatus.Accepted &&
              request.pickupCode && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-lg bg-emerald-800 text-white flex items-center justify-center shrink-0">
                      <KeyRound className="h-4 w-4 text-amber-300" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-emerald-900">
                        {t.request.pickupCodeLabel}
                      </p>
                      <p className="text-xs text-emerald-700">
                        {t.request.pickupCodeHint}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      dir="ltr"
                      className="font-mono text-lg font-extrabold tracking-[0.2em] bg-white px-3.5 py-1.5 rounded-lg border border-emerald-300 text-emerald-950"
                    >
                      {request.pickupCode}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        handleCopyCode(request.id, request.pickupCode || "")
                      }
                      className="border-emerald-300 text-emerald-800 hover:bg-emerald-100"
                    >
                      {copiedId === request.id ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              )}

            {/* Provider View: Verify Pickup Code to Complete + Optional Release */}
            {!isCharityView &&
              request.status === RequestStatus.Accepted &&
              onComplete && (
                <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-2.5">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
                      <div className="flex items-center gap-2 text-xs font-semibold text-amber-900 shrink-0">
                        <KeyRound className="h-4 w-4 text-amber-700" />
                        <span>{t.request.confirmCompleteTitle}:</span>
                      </div>

                      <div className="flex flex-1 items-center gap-2">
                        <Input
                          dir="ltr"
                          maxLength={6}
                          value={codeInputs[request.id] || ""}
                          onChange={(e) =>
                            setCodeInputs((prev) => ({
                              ...prev,
                              [request.id]: e.target.value.toUpperCase(),
                            }))
                          }
                          placeholder={t.request.enterPickupCode}
                          className="font-mono uppercase tracking-widest bg-white max-w-[200px] h-9 text-sm"
                        />
                        <Button
                          size="sm"
                          disabled={isBusy}
                          onClick={() => handleCompleteSubmit(request.id)}
                          className="bg-amber-700 hover:bg-amber-800 text-white font-semibold shrink-0"
                        >
                          {isBusy ? (
                            <Loader2 className="me-1.5 h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="me-1.5 h-3.5 w-3.5" />
                          )}
                          {t.request.completeBtn}
                        </Button>
                      </div>
                    </div>

                    {onRelease && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={isBusy}
                        onClick={() =>
                          handleAction(request.id, () => onRelease(request.id))
                        }
                        className="text-xs text-slate-600 hover:text-red-700 hover:bg-red-50 w-fit"
                      >
                        <RotateCcw className="me-1.5 h-3.5 w-3.5" />
                        {locale === "ar"
                          ? "تأخر المندوب؟ فك الحجز"
                          : "No-show? Release"}
                      </Button>
                    )}
                  </div>

                  {codeErrors[request.id] && (
                    <p className="text-xs font-medium text-red-600">
                      {codeErrors[request.id]}
                    </p>
                  )}
                </div>
              )}
          </div>
        )
      })}
    </div>
  )
}