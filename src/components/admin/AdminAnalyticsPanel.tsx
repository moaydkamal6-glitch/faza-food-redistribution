"use client"

import { useMemo } from "react"
import {
  AlertTriangle,
  CheckCircle2,
  Leaf,
  MapPin,
  Scale,
  Tag,
  TrendingUp,
  UserCheck,
  Utensils,
} from "lucide-react"
import { JORDAN_GOVERNORATES, useLanguage } from "@/lib/i18n"
import {
  Donation,
  DonationRequest,
  DonationStatus,
  RequestStatus,
  Role,
  User,
} from "@/types"
import { Card } from "@/components/ui/card"

interface AdminAnalyticsPanelProps {
  donations: Donation[]
  requests: DonationRequest[]
  profiles: User[]
  onJumpToTab: (tab: string) => void
}

export function AdminAnalyticsPanel({
  donations,
  requests,
  profiles,
  onJumpToTab,
}: AdminAnalyticsPanelProps) {
  const { locale, getCategoryLabel } = useLanguage()

  const stats = useMemo(() => {
    const completedDonations = donations.filter(
      (d) => d.status === DonationStatus.Completed
    )
    const activeDonations = donations.filter(
      (d) =>
        d.status === DonationStatus.Active &&
        new Date(d.expiryDate) > new Date()
    )
    const expiredDonations = donations.filter(
      (d) =>
        d.status === DonationStatus.Expired ||
        (d.status !== DonationStatus.Completed &&
          new Date(d.expiryDate) <= new Date())
    )

    const rescuedKg = completedDonations.reduce(
      (sum, d) => sum + Number(d.estimatedWeightKg ?? 5),
      0
    )
    const totalPledgedKg = donations.reduce(
      (sum, d) => sum + Number(d.estimatedWeightKg ?? 5),
      0
    )
    const estimatedMeals = Math.round(rescuedKg * 2.5)
    const co2SavedKg = Math.round(rescuedKg * 2.5 * 10) / 10
    const completionRate =
      donations.length > 0
        ? Math.round((completedDonations.length / donations.length) * 100)
        : 0

    const pendingVerificationCount = profiles.filter(
      (p) => p.role !== Role.Admin && !p.isVerified && !p.isSuspended
    ).length
    const suspendedCount = profiles.filter((p) => p.isSuspended).length
    const activeReservationsCount = requests.filter(
      (r) => r.status === RequestStatus.Accepted
    ).length

    // Distribution by Jordan Governorates
    const govCounts: Record<string, { label: string; count: number; kg: number }> = {}
    donations.forEach((d) => {
      const loc = d.location.toLowerCase()
      const matched = JORDAN_GOVERNORATES.find(
        (g) =>
          loc.includes(g.ar.toLowerCase()) ||
          loc.includes(g.en.toLowerCase()) ||
          loc.includes(g.value.toLowerCase())
      )
      const key = matched ? matched.value : "Other"
      const label = matched
        ? locale === "ar"
          ? matched.ar
          : matched.en
        : locale === "ar"
          ? "أخرى"
          : "Other"

      if (!govCounts[key]) {
        govCounts[key] = { label, count: 0, kg: 0 }
      }
      govCounts[key].count += 1
      govCounts[key].kg += Number(d.estimatedWeightKg ?? 5)
    })

    const governorateBreakdown = Object.values(govCounts).sort(
      (a, b) => b.count - a.count
    )

    // Distribution by Category
    const catCounts: Record<string, number> = {}
    donations.forEach((d) => {
      const key = d.category || "other"
      catCounts[key] = (catCounts[key] || 0) + 1
    })

    const categoryBreakdown = Object.entries(catCounts)
      .map(([category, count]) => ({
        category,
        label: getCategoryLabel(category),
        count,
        percent:
          donations.length > 0
            ? Math.round((count / donations.length) * 100)
            : 0,
      }))
      .sort((a, b) => b.count - a.count)

    return {
      rescuedKg,
      totalPledgedKg,
      estimatedMeals,
      co2SavedKg,
      completionRate,
      activeCount: activeDonations.length,
      completedCount: completedDonations.length,
      expiredCount: expiredDonations.length,
      pendingVerificationCount,
      suspendedCount,
      activeReservationsCount,
      governorateBreakdown,
      categoryBreakdown,
    }
  }, [donations, requests, profiles, locale, getCategoryLabel])

  const maxGovCount = Math.max(
    1,
    ...stats.governorateBreakdown.map((g) => g.count)
  )

  return (
    <div className="space-y-5">
      {/* Quick Operational Alerts */}
      {(stats.pendingVerificationCount > 0 ||
        stats.activeReservationsCount > 0 ||
        stats.suspendedCount > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {stats.pendingVerificationCount > 0 && (
            <button
              type="button"
              onClick={() => onJumpToTab("users")}
              className="flex items-center justify-between gap-3 p-4 rounded-2xl border border-amber-200 bg-amber-50/80 hover:bg-amber-50 transition-colors text-start cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                  <UserCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-amber-900">
                    {locale === "ar"
                      ? "حسابات بانتظار التوثيق"
                      : "Pending Verification"}
                  </p>
                  <p className="text-sm font-extrabold text-amber-950">
                    {stats.pendingVerificationCount}{" "}
                    {locale === "ar" ? "جهة جديدة" : "organisation(s)"}
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold text-amber-800">
                {locale === "ar" ? "مراجعة ←" : "Review →"}
              </span>
            </button>
          )}

          {stats.activeReservationsCount > 0 && (
            <button
              type="button"
              onClick={() => onJumpToTab("requests")}
              className="flex items-center justify-between gap-3 p-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-50 transition-colors text-start cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                  <TrendingUp className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-emerald-900">
                    {locale === "ar"
                      ? "حجوزات بانتظار الاستلام"
                      : "Active Pickups in Progress"}
                  </p>
                  <p className="text-sm font-extrabold text-emerald-950">
                    {stats.activeReservationsCount}{" "}
                    {locale === "ar" ? "طلب مقبول" : "accepted request(s)"}
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold text-emerald-800">
                {locale === "ar" ? "متابعة ←" : "Inspect →"}
              </span>
            </button>
          )}

          {stats.suspendedCount > 0 && (
            <button
              type="button"
              onClick={() => onJumpToTab("users")}
              className="flex items-center justify-between gap-3 p-4 rounded-2xl border border-red-200 bg-red-50/70 hover:bg-red-50 transition-colors text-start cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-red-100 text-red-700 flex items-center justify-center shrink-0">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-red-900">
                    {locale === "ar" ? "حسابات مجمّدة" : "Suspended Accounts"}
                  </p>
                  <p className="text-sm font-extrabold text-red-950">
                    {stats.suspendedCount}{" "}
                    {locale === "ar" ? "حساب موقوف" : "account(s)"}
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold text-red-700">
                {locale === "ar" ? "عرض ←" : "View →"}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Environmental & Social Impact Banner */}
      <Card className="p-6 rounded-2xl border-emerald-200/80 bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
          <div>
            <p className="text-xs font-semibold text-emerald-200 uppercase tracking-wider">
              {locale === "ar"
                ? "الأثر البيئي والمجتمعي المباشر"
                : "Live Environmental & Community Impact"}
            </p>
            <h2 className="text-xl font-extrabold mt-0.5">
              {locale === "ar"
                ? "ملخّص إنقاذ الطعام في المملكة"
                : "Jordan Food Rescue Impact Summary"}
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/10 border border-white/15 px-3 py-1.5 rounded-full w-fit">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
            {locale === "ar"
              ? `نسبة الإتمام: ${stats.completionRate}%`
              : `Completion Rate: ${stats.completionRate}%`}
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-xl bg-white/10 border border-white/10 p-4">
            <div className="flex items-center gap-2 text-emerald-200 text-xs font-semibold">
              <Scale className="h-4 w-4" />
              <span>
                {locale === "ar" ? "الوزن المنقذ فعلياً" : "Rescued Weight"}
              </span>
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold mt-2">
              {stats.rescuedKg}{" "}
              <span className="text-sm font-semibold text-emerald-200">
                {locale === "ar" ? "كغم" : "kg"}
              </span>
            </p>
            <p className="text-[11px] text-emerald-200/80 mt-1">
              {locale === "ar"
                ? `إجمالي المعروض: ${stats.totalPledgedKg} كغم`
                : `Total listed: ${stats.totalPledgedKg} kg`}
            </p>
          </div>

          <div className="rounded-xl bg-white/10 border border-white/10 p-4">
            <div className="flex items-center gap-2 text-amber-200 text-xs font-semibold">
              <Utensils className="h-4 w-4" />
              <span>
                {locale === "ar" ? "وجبات تقديرية" : "Estimated Meals"}
              </span>
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold mt-2">
              {stats.estimatedMeals.toLocaleString()}
            </p>
            <p className="text-[11px] text-emerald-200/80 mt-1">
              {locale === "ar"
                ? "بمعدل 2.5 وجبة لكل كغم"
                : "~2.5 meals per rescued kg"}
            </p>
          </div>

          <div className="rounded-xl bg-white/10 border border-white/10 p-4">
            <div className="flex items-center gap-2 text-emerald-200 text-xs font-semibold">
              <Leaf className="h-4 w-4" />
              <span>
                {locale === "ar" ? "انبعاثات CO₂ موفّرة" : "CO₂ Prevented"}
              </span>
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold mt-2">
              {stats.co2SavedKg}{" "}
              <span className="text-sm font-semibold text-emerald-200">
                {locale === "ar" ? "كغم" : "kg"}
              </span>
            </p>
            <p className="text-[11px] text-emerald-200/80 mt-1">
              {locale === "ar"
                ? "تم تجنّبها من مكبات النفايات"
                : "Diverted from landfills"}
            </p>
          </div>

          <div className="rounded-xl bg-white/10 border border-white/10 p-4">
            <div className="flex items-center gap-2 text-rose-200 text-xs font-semibold">
              <TrendingUp className="h-4 w-4" />
              <span>
                {locale === "ar" ? "حالة دورة الحياة" : "Lifecycle Status"}
              </span>
            </div>
            <div className="mt-2 space-y-1 text-xs font-semibold">
              <div className="flex justify-between">
                <span className="text-emerald-200">
                  {locale === "ar" ? "متاح الآن" : "Live"}
                </span>
                <span>{stats.activeCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-amber-200">
                  {locale === "ar" ? "تم تسليمه" : "Completed"}
                </span>
                <span>{stats.completedCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-rose-200">
                  {locale === "ar" ? "منتهي/مؤرشف" : "Expired"}
                </span>
                <span>{stats.expiredCount}</span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Breakdown Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Governorate Breakdown */}
        <Card className="p-5 sm:p-6 rounded-2xl border-slate-200 bg-white">
          <div className="flex items-center gap-2 mb-4">
            <MapPin className="h-5 w-5 text-emerald-700" />
            <h3 className="text-base font-bold text-slate-900">
              {locale === "ar"
                ? "التوزيع الجغرافي حسب المحافظات"
                : "Donations by Governorate"}
            </h3>
          </div>

          {stats.governorateBreakdown.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">
              {locale === "ar"
                ? "لا توجد تبرعات مسجّلة بعد."
                : "No donation data available yet."}
            </p>
          ) : (
            <div className="space-y-3.5">
              {stats.governorateBreakdown.map((item) => {
                const widthPercent = Math.max(
                  8,
                  Math.round((item.count / maxGovCount) * 100)
                )
                return (
                  <div key={item.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs sm:text-sm">
                      <span className="font-semibold text-slate-800">
                        {item.label}
                      </span>
                      <span className="text-slate-500 font-medium">
                        {item.count}{" "}
                        {locale === "ar" ? "تبرّع" : "listings"} · {item.kg}{" "}
                        {locale === "ar" ? "كغم" : "kg"}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-700 transition-all duration-500"
                        style={{ width: `${widthPercent}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </Card>

        {/* Food Category Breakdown */}
        <Card className="p-5 sm:p-6 rounded-2xl border-slate-200 bg-white">
          <div className="flex items-center gap-2 mb-4">
            <Tag className="h-5 w-5 text-[#9F1239]" />
            <h3 className="text-base font-bold text-slate-900">
              {locale === "ar"
                ? "توزيع التبرعات حسب نوع الطعام"
                : "Donations by Food Category"}
            </h3>
          </div>

          {stats.categoryBreakdown.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">
              {locale === "ar"
                ? "لا توجد بيانات تصنيفات بعد."
                : "No category data available yet."}
            </p>
          ) : (
            <div className="space-y-3.5">
              {stats.categoryBreakdown.map((item) => (
                <div key={item.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-semibold text-slate-800">
                      {item.label}
                    </span>
                    <span className="text-slate-500 font-medium">
                      {item.count} ({item.percent}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amber-500 transition-all duration-500"
                      style={{ width: `${Math.max(8, item.percent)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
