"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  HandHeart,
  KeyRound,
  Leaf,
  Lock,
  MapPin,
  PackageCheck,
  Scale,
  ShieldCheck,
  Sparkles,
  Store,
  Users,
} from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { fetchPublicImpactStats, type PublicImpactStats } from "@/lib/db"
import { JORDAN_GOVERNORATES, useLanguage } from "@/lib/i18n"
import { useRealtimeSync } from "@/hooks/use-realtime-sync"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"

function TatreezDivider() {
  return (
    <div className="flex items-center justify-center gap-2 py-2" aria-hidden="true">
      <span className="h-px w-12 bg-gradient-to-r from-transparent to-[#9F1239]/40" />
      <span className="h-2 w-2 rotate-45 bg-[#9F1239]" />
      <span className="h-2.5 w-2.5 rotate-45 border-2 border-emerald-800 bg-amber-100" />
      <span className="h-2 w-2 rotate-45 bg-[#9F1239]" />
      <span className="h-px w-12 bg-gradient-to-l from-transparent to-[#9F1239]/40" />
    </div>
  )
}

export default function HomePage() {
  const { user, isLoading } = useAuth()
  const { t, locale, isRTL } = useLanguage()
  const router = useRouter()

  const [stats, setStats] = useState<PublicImpactStats>({
    rescuedKg: 0,
    completedDonations: 0,
    activeDonations: 0,
    verifiedProviders: 0,
    verifiedCharities: 0,
  })
  const [statsLoading, setStatsLoading] = useState(true)

  const loadStats = useCallback(async (silent = false) => {
    if (!silent) setStatsLoading(true)
    try {
      const data = await fetchPublicImpactStats()
      setStats(data)
    } finally {
      if (!silent) setStatsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadStats(false)
  }, [loadStats])

  useRealtimeSync({
    tables: ["donations", "donation_requests"],
    debounceMs: 450,
    onChange: () => {
      loadStats(true)
    },
  })

  const rescuedKgRounded = Math.round(stats.rescuedKg)
  const estimatedMeals = Math.round(stats.rescuedKg * 2.5)
  const estimatedCo2Kg = Math.round(stats.rescuedKg * 2.5)
  const verifiedPartners = stats.verifiedProviders + stats.verifiedCharities
  const formatNumber = (value: number) => value.toLocaleString("en-US")

  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight
  const dashboardHref = user ? `/${user.role}/dashboard` : "/register"

  return (
    <div className="min-h-[calc(100vh-4.25rem)] bg-white">
      {/* Hero Section with Modern Jordanian Heritage Identity */}
      <section className="relative overflow-hidden jordan-pattern pt-14 pb-20 px-4 sm:px-6 lg:px-8 border-b border-amber-900/10">
        {/* Soft ambient glows */}
        <div
          className="pointer-events-none absolute -top-24 start-1/2 -translate-x-1/2 h-72 w-[36rem] rounded-full bg-emerald-200/25 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative max-w-5xl mx-auto text-center">
          {/* Jordanian Identity Pill */}
          <div className="inline-flex items-center gap-2 rounded-full bg-white/95 border border-[#9F1239]/25 px-4 py-1.5 text-xs font-bold text-[#9F1239] shadow-xs mb-5">
            <span className="flex items-center gap-0.5" aria-hidden="true">
              <span className="h-2 w-2 rounded-full bg-[#111827]" />
              <span className="h-2 w-2 rounded-full bg-[#007A3D]" />
              <span className="h-2 w-2 rounded-full bg-[#CE1126]" />
            </span>
            <span>{t.home.heroEyebrow}</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.2]">
            {t.home.heroTitlePart1}{" "}
            <span className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-[#9F1239] bg-clip-text text-transparent">
              {t.home.heroTitlePart2}
            </span>
          </h1>

          <div className="mt-4">
            <TatreezDivider />
          </div>

          <p className="mt-4 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            {t.home.heroSubtitle}
          </p>

          {/* CTA Buttons */}
          <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            {!isLoading && user ? (
              <Button
                size="lg"
                onClick={() => router.push(dashboardHref)}
                className="w-full sm:w-auto h-12 px-8 bg-emerald-800 hover:bg-emerald-900 text-white text-base font-bold shadow-md shadow-emerald-950/10"
              >
                {t.home.ctaDashboard}
                <ArrowIcon className="ms-2 h-4 w-4" />
              </Button>
            ) : (
              <>
                <Button
                  size="lg"
                  onClick={() => router.push("/register")}
                  className="w-full sm:w-auto h-12 px-8 bg-emerald-800 hover:bg-emerald-900 text-white text-base font-bold shadow-md shadow-emerald-950/10"
                >
                  {t.home.ctaPrimary}
                  <ArrowIcon className="ms-2 h-4 w-4" />
                </Button>

                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => router.push("/login")}
                  className="w-full sm:w-auto h-12 px-8 bg-white/90 border-slate-300 text-slate-800 hover:bg-rose-50/70 hover:text-[#9F1239] hover:border-[#9F1239]/30 text-base font-semibold"
                >
                  {t.home.ctaSecondary}
                </Button>
              </>
            )}
          </div>

          {/* Live Platform Impact Stats from Supabase */}
          <div className="mt-14">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 mb-3">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
              </span>
              {t.home.liveBadge}
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 max-w-4xl mx-auto">
              {/* Active Donations Now */}
              <div className="rounded-2xl bg-white/95 border border-emerald-100 p-5 shadow-xs">
                <PackageCheck className="h-5 w-5 text-emerald-700 mx-auto mb-2" />
                <p className="text-3xl font-extrabold text-emerald-900">
                  {statsLoading ? (
                    <span className="inline-block h-8 w-14 rounded-md bg-emerald-100/80 animate-pulse align-middle" />
                  ) : (
                    formatNumber(stats.activeDonations)
                  )}
                </p>
                <p className="text-xs sm:text-sm font-medium text-slate-700 mt-1">
                  {locale === "ar" ? "تبرعات متاحة الآن" : "Available Now"}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  {locale === "ar"
                    ? `${formatNumber(stats.completedDonations)} عملية تسليم مكتملة`
                    : `${formatNumber(stats.completedDonations)} completed deliveries`}
                </p>
              </div>

              {/* Estimated Meals Saved */}
              <div className="rounded-2xl bg-white/95 border border-amber-100 p-5 shadow-xs">
                <Sparkles className="h-5 w-5 text-amber-600 mx-auto mb-2" />
                <p className="text-3xl font-extrabold text-amber-700">
                  {statsLoading ? (
                    <span className="inline-block h-8 w-14 rounded-md bg-amber-100/80 animate-pulse align-middle" />
                  ) : (
                    formatNumber(estimatedMeals)
                  )}
                </p>
                <p className="text-xs sm:text-sm font-medium text-slate-700 mt-1">
                  {locale === "ar" ? "وجبة تقديرية منقذة" : "Estimated Meals Saved"}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  {locale === "ar"
                    ? "بمعدل ~2.5 وجبة لكل كغم"
                    : "~2.5 meals per kg rescued"}
                </p>
              </div>

              {/* Kilograms Rescued + CO2 */}
              <div className="rounded-2xl bg-white/95 border border-rose-100 p-5 shadow-xs">
                <Scale className="h-5 w-5 text-[#9F1239] mx-auto mb-2" />
                <p className="text-3xl font-extrabold text-[#9F1239]">
                  {statsLoading ? (
                    <span className="inline-block h-8 w-14 rounded-md bg-rose-100/80 animate-pulse align-middle" />
                  ) : (
                    formatNumber(rescuedKgRounded)
                  )}
                </p>
                <p className="text-xs sm:text-sm font-medium text-slate-700 mt-1">
                  {t.home.statKg}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  {locale === "ar"
                    ? `منع ~${formatNumber(estimatedCo2Kg)} كغم CO₂`
                    : `~${formatNumber(estimatedCo2Kg)} kg CO₂ prevented`}
                </p>
              </div>

              {/* Verified Partners */}
              <div className="rounded-2xl bg-white/95 border border-slate-200 p-5 shadow-xs">
                <Users className="h-5 w-5 text-slate-700 mx-auto mb-2" />
                <p className="text-3xl font-extrabold text-slate-900">
                  {statsLoading ? (
                    <span className="inline-block h-8 w-14 rounded-md bg-slate-200/80 animate-pulse align-middle" />
                  ) : (
                    formatNumber(verifiedPartners)
                  )}
                </p>
                <p className="text-xs sm:text-sm font-medium text-slate-700 mt-1">
                  {locale === "ar" ? "جهات موثّقة" : "Verified Partners"}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  {locale === "ar"
                    ? `${formatNumber(stats.verifiedProviders)} مزوّد • ${formatNumber(stats.verifiedCharities)} جمعية`
                    : `${formatNumber(stats.verifiedProviders)} providers • ${formatNumber(stats.verifiedCharities)} charities`}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Jordanian 12 Governorates Strip */}
      <section className="py-8 px-4 sm:px-6 lg:px-8 bg-slate-950 text-white">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-amber-300 mb-4">
            <MapPin className="h-4 w-4" />
            <span>{t.home.governoratesTitle}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {JORDAN_GOVERNORATES.map((gov) => (
              <span
                key={gov.value}
                className="px-3 py-1 rounded-full text-xs font-medium bg-white/10 text-slate-100 border border-white/10 hover:bg-emerald-800/70 hover:border-emerald-500/40 transition-colors"
              >
                {locale === "ar" ? gov.ar : gov.en}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-extrabold text-slate-900">
              {t.home.howTitle}
            </h2>
            <p className="text-slate-500 mt-2.5">{t.home.howSubtitle}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="p-6 border-slate-200 bg-white hover:shadow-md transition-shadow">
              <div className="h-12 w-12 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center mb-4">
                <Store className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                {t.home.step1Title}
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                {t.home.step1Desc}
              </p>
            </Card>

            <Card className="p-6 border-slate-200 bg-white hover:shadow-md transition-shadow">
              <div className="h-12 w-12 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center mb-4">
                <Clock className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                {t.home.step2Title}
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                {t.home.step2Desc}
              </p>
            </Card>

            <Card className="p-6 border-slate-200 bg-white hover:shadow-md transition-shadow">
              <div className="h-12 w-12 rounded-xl bg-rose-100 text-[#9F1239] flex items-center justify-center mb-4">
                <KeyRound className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                {t.home.step3Title}
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                {t.home.step3Desc}
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Role Cards */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 jordan-pattern border-y border-amber-900/10">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="p-8 border-emerald-200/80 bg-white shadow-sm flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200/70 mb-4">
                <Leaf className="h-3.5 w-3.5" />
                {t.home.providerBadge}
              </div>
              <h3 className="text-2xl font-extrabold text-slate-900 leading-snug">
                {t.home.providerCardTitle}
              </h3>
              <ul className="mt-5 space-y-3 text-sm text-slate-600">
                {t.home.providerPoints.map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Button
              onClick={() => router.push("/register")}
              className="mt-7 w-full sm:w-fit bg-emerald-800 hover:bg-emerald-900 text-white font-semibold px-6"
            >
              {t.home.providerCta}
              <ArrowIcon className="ms-2 h-4 w-4" />
            </Button>
          </Card>

          <Card className="p-8 border-rose-200/80 bg-white shadow-sm flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#9F1239] bg-rose-50 px-3 py-1 rounded-full border border-rose-200/70 mb-4">
                <HandHeart className="h-3.5 w-3.5" />
                {t.home.charityBadge}
              </div>
              <h3 className="text-2xl font-extrabold text-slate-900 leading-snug">
                {t.home.charityCardTitle}
              </h3>
              <ul className="mt-5 space-y-3 text-sm text-slate-600">
                {t.home.charityPoints.map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <ShieldCheck className="h-4 w-4 text-[#9F1239] shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Button
              variant="outline"
              onClick={() => router.push("/register")}
              className="mt-7 w-full sm:w-fit border-[#9F1239]/30 text-[#9F1239] hover:bg-rose-50 font-semibold px-6"
            >
              {t.home.charityCta}
              <ArrowIcon className="ms-2 h-4 w-4" />
            </Button>
          </Card>
        </div>
      </section>

      {/* Security & Trust Strip */}
      <section className="py-14 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-extrabold text-slate-900">
              {t.home.trustTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="flex items-start gap-3.5 p-5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <ShieldCheck className="h-6 w-6 text-emerald-800 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  {t.home.trust1Title}
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {t.home.trust1Desc}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <KeyRound className="h-6 w-6 text-[#9F1239] shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  {t.home.trust2Title}
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {t.home.trust2Desc}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <Lock className="h-6 w-6 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  {t.home.trust3Title}
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {t.home.trust3Desc}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-start">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-emerald-800 text-white flex items-center justify-center">
              <Leaf className="h-4 w-4 text-amber-300" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">
                {t.home.footerRights}
              </p>
              <p className="text-xs text-slate-500">{t.home.footerTagline}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#9F1239]">
            <span className="h-2 w-2 rounded-full bg-[#111827]" />
            <span className="h-2 w-2 rounded-full bg-[#007A3D]" />
            <span className="h-2 w-2 rounded-full bg-[#CE1126]" />
            <span className="ms-1 text-slate-600">Amman, Jordan</span>
          </div>
        </div>
      </footer>
    </div>
  )
}