"use client"

import {
  BadgeCheck,
  Ban,
  Clock,
  History,
  Megaphone,
  ShieldCheck,
  Trash2,
  UserCheck,
  XCircle,
} from "lucide-react"
import { useLanguage } from "@/lib/i18n"
import { AuditLog, User } from "@/types"
import { Badge } from "@/components/ui/badge"

interface AdminAuditLogListProps {
  logs: AuditLog[]
  profilesMap: Record<string, User>
}

export function AdminAuditLogList({
  logs,
  profilesMap,
}: AdminAuditLogListProps) {
  const { locale } = useLanguage()

  const getActionMeta = (action: string) => {
    switch (action) {
      case "verify_user":
        return {
          label: locale === "ar" ? "توثيق حساب" : "Verified Account",
          badge: "bg-emerald-100 text-emerald-800 border-emerald-200",
          Icon: BadgeCheck,
        }
      case "unverify_user":
        return {
          label: locale === "ar" ? "إلغاء توثيق" : "Revoked Verification",
          badge: "bg-slate-100 text-slate-700 border-slate-200",
          Icon: XCircle,
        }
      case "suspend_user":
        return {
          label: locale === "ar" ? "تجميد حساب" : "Suspended Account",
          badge: "bg-red-100 text-red-800 border-red-200",
          Icon: Ban,
        }
      case "unsuspend_user":
        return {
          label: locale === "ar" ? "فك تجميد حساب" : "Restored Account",
          badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
          Icon: UserCheck,
        }
      case "delete_donation":
        return {
          label: locale === "ar" ? "إزالة تبرّع" : "Removed Donation",
          badge: "bg-rose-100 text-rose-800 border-rose-200",
          Icon: Trash2,
        }
      case "update_announcement":
        return {
          label: locale === "ar" ? "تحديث إعلان المنصة" : "Updated Banner",
          badge: "bg-amber-100 text-amber-800 border-amber-200",
          Icon: Megaphone,
        }
      default:
        return {
          label: action,
          badge: "bg-slate-100 text-slate-700 border-slate-200",
          Icon: ShieldCheck,
        }
    }
  }

  const formatDetails = (log: AuditLog): string => {
    const d = log.details || {}
    if (d.organisation) {
      return `${String(d.organisation)}${d.email ? ` (${String(d.email)})` : ""}`
    }
    if (d.title) {
      return `${String(d.title)}${d.location ? ` — ${String(d.location)}` : ""}`
    }
    if (typeof d.enabled === "boolean") {
      const stateText = d.enabled
        ? locale === "ar"
          ? "مفعّل"
          : "Enabled"
        : locale === "ar"
          ? "مخفي"
          : "Hidden"
      return d.text_ar ? `${stateText}: "${String(d.text_ar)}"` : stateText
    }
    return log.targetId || "—"
  }

  if (logs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-14 px-4 text-center rounded-2xl border border-dashed border-slate-300 bg-white">
        <History className="h-10 w-10 text-slate-300 mb-2.5" />
        <p className="text-sm font-medium text-slate-600">
          {locale === "ar"
            ? "سجل الرقابة الأمني فارغ حالياً — ستُوثَّق هنا تلقائياً كل عمليات التوثيق والتجميد والحذف."
            : "No audit events recorded yet — all administrative actions are logged here automatically."}
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100/80 border border-slate-200 text-xs text-slate-600">
        <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />
        <span>
          {locale === "ar"
            ? "هذا السجل محمي على مستوى الخادم للقراءة فقط ولا يمكن تعديله أو حذفه لضمان الشفافية والأمان."
            : "This ledger is append-only and protected at the database level for full auditability."}
        </span>
      </div>

      {logs.map((log) => {
        const meta = getActionMeta(log.action)
        const Icon = meta.Icon
        const actor = log.actorId ? profilesMap[log.actorId] : null
        const timestamp = new Date(log.createdAt).toLocaleString(
          locale === "ar" ? "ar-JO" : "en-GB",
          {
            dateStyle: "medium",
            timeStyle: "short",
          }
        )

        return (
          <div
            key={log.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-slate-200 bg-white shadow-xs"
          >
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className={`${meta.badge} flex items-center gap-1`}>
                  <Icon className="h-3.5 w-3.5" />
                  {meta.label}
                </Badge>
                <span className="text-sm font-bold text-slate-900 break-words">
                  {formatDetails(log)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                <span>
                  {locale === "ar" ? "بواسطة:" : "By:"}{" "}
                  <strong className="text-slate-700">
                    {actor?.organisation || actor?.name || "Admin"}
                  </strong>
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {timestamp}
                </span>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
