"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import dynamic from "next/dynamic"
import {
  BadgeCheck,
  CheckCircle2,
  Clock,
  Flame,
  Inbox,
  LayoutGrid,
  Map as MapIcon,
  PackageCheck,
  RefreshCw,
  Search,
} from "lucide-react"
import { toast } from "sonner"
import { useAuth } from "@/lib/auth-context"
import { JORDAN_GOVERNORATES, useLanguage } from "@/lib/i18n"
import { FOOD_CATEGORIES } from "@/lib/schemas"
import { useRealtimeSync } from "@/hooks/use-realtime-sync"
import {
  createDonationRequestDb,
  fetchAllDonations,
  fetchCharityRequests,
  fetchOrganisationDirectory,
  syncExpiredDonationsRpc,
} from "@/lib/db"
import {
  Donation,
  DonationRequest,
  DonationStatus,
  OrganisationSummary,
  RequestStatus,
} from "@/types"
import { DonationCard } from "@/components/donations/DonationCard"
import { RequestList } from "@/components/requests/RequestList"
import { DashboardSkeleton } from "@/components/ui/dashboard-skeleton"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

const DonationsMap = dynamic(
  () =>
    import("@/components/map/DonationsMap").then((mod) => mod.DonationsMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-[440px] w-full rounded-2xl border border-slate-200 bg-slate-100 animate-pulse" />
    ),
  }
)

export default function CharityDashboardPage() {
  const { user, isLoading: authLoading } = useAuth()
  const { t, locale, getCategoryLabel } = useLanguage()

  const [donations, setDonations] = useState<Donation[]>([])
  const [requests, setRequests] = useState<DonationRequest[]>([])
  const [directory, setDirectory] = useState<
    Record<string, OrganisationSummary>
  >({})
  const [isLoadingData, setIsLoadingData] = useState(true)
  const [requestingId, setRequestingId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [governorateFilter, setGovernorateFilter] = useState("all")
  const [sortBy, setSortBy] = useState<"fefo" | "newest">("fefo")
  const [viewMode, setViewMode] = useState<"grid" | "map">("grid")

  const loadData = useCallback(
    async (silent = false) => {
      if (!user) return
      try {
        if (!silent) {
          setIsLoadingData(true)
          await syncExpiredDonationsRpc()
        }

        const [allDonations, myRequests, orgs] = await Promise.all([
          fetchAllDonations(),
          fetchCharityRequests(user.id),
          fetchOrganisationDirectory(),
        ])
        setDonations(allDonations)
        setRequests(myRequests)
        setDirectory(orgs)
      } catch (err) {
        if (!silent) {
          toast.error(err instanceof Error ? err.message : t.auth.genericError)
        }
      } finally {
        if (!silent) setIsLoadingData(false)
      }
    },
    [user, t.auth.genericError]
  )

  useEffect(() => {
    if (!authLoading && user) {
      loadData(false)
    }
  }, [authLoading, user, loadData])

  useRealtimeSync({
    tables: ["donations", "donation_requests"],
    enabled: Boolean(user),
    onChange: () => {
      loadData(true)
    },
  })

  const donationsMap = useMemo(() => {
    const map: Record<string, Donation> = {}
    donations.forEach((d) => {
      map[d.id] = d
    })
    return map
  }, [donations])

  const requestedDonationIds = useMemo(
    () =>
      new Set(
        requests
          .filter(
            (r) =>
              r.status === RequestStatus.Pending ||
              r.status === RequestStatus.Accepted
          )
          .map((r) => r.donationId)
      ),
    [requests]
  )

  const liveAvailableDonations = useMemo(() => {
    const now = new Date()
    return donations.filter(
      (d) =>
        d.status === DonationStatus.Active && new Date(d.expiryDate) > now
    )
  }, [donations])

  const urgentAvailableCount = useMemo(() => {
    const now = Date.now()
    return liveAvailableDonations.filter((d) => {
      const hoursLeft =
        (new Date(d.expiryDate).getTime() - now) / (1000 * 60 * 60)
      return hoursLeft > 0 && hoursLeft <= 48
    }).length
  }, [liveAvailableDonations])

  const filteredDonations = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    const selectedGov =
      governorateFilter !== "all"
        ? JORDAN_GOVERNORATES.find((g) => g.value === governorateFilter)
        : null

    return liveAvailableDonations
      .filter((d) => {
        if (categoryFilter !== "all" && d.category !== categoryFilter) {
          return false
        }
        if (selectedGov) {
          const loc = d.location.toLowerCase()
          const matchesGov =
            loc.includes(selectedGov.ar.toLowerCase()) ||
            loc.includes(selectedGov.en.toLowerCase()) ||
            loc.includes(selectedGov.value.toLowerCase())
          if (!matchesGov) return false
        }
        if (!query) return true
        const providerOrg =
          directory[d.providerId]?.organisation?.toLowerCase() || ""
        return (
          d.title.toLowerCase().includes(query) ||
          d.description.toLowerCase().includes(query) ||
          d.location.toLowerCase().includes(query) ||
          providerOrg.includes(query)
        )
      })
      .sort((a, b) => {
        if (sortBy === "fefo") {
          return (
            new Date(a.expiryDate).getTime() -
            new Date(b.expiryDate).getTime()
          )
        }
        return (
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
        )
      })
  }, [
    liveAvailableDonations,
    categoryFilter,
    governorateFilter,
    searchQuery,
    directory,
    sortBy,
  ])

  const selectedCategoryLabel =
    categoryFilter === "all"
      ? t.categories.all
      : getCategoryLabel(categoryFilter)

  const selectedGovObj = JORDAN_GOVERNORATES.find(
    (g) => g.value === governorateFilter
  )
  const selectedGovernorateLabel =
    governorateFilter === "all" || !selectedGovObj
      ? t.common.allGovernorates
      : locale === "ar"
        ? selectedGovObj.ar
        : selectedGovObj.en

  const selectedSortLabel =
    sortBy === "fefo"
      ? locale === "ar"
        ? "الأولوية: الأقرب انتهاءً أولاً"
        : "Priority: Soonest Expiring"
      : locale === "ar"
        ? "الأحدث نشراً"
        : "Newest Posted"

  const handleRequestDonation = async (donation: Donation) => {
    if (!user) return
    try {
      setRequestingId(donation.id)
      await createDonationRequestDb(donation.id, user.id)
      toast.success(
        locale === "ar"
          ? `تم إرسال طلبك لتبرّع "${donation.title}". سيظهر لك كود الاستلام فور قبول المزوّد.`
          : `Pickup request sent for "${donation.title}". Your pickup code will appear once approved.`
      )
      await loadData(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.auth.genericError)
    } finally {
      setRequestingId(null)
    }
  }

  if (
    authLoading ||
    (isLoadingData && donations.length === 0 && requests.length === 0)
  ) {
    return <DashboardSkeleton statsCount={3} />
  }

  if (!user) return null

  const availableNowCount = liveAvailableDonations.length
  const pendingCount = requests.filter(
    (r) => r.status === RequestStatus.Pending
  ).length
  const approvedCount = requests.filter(
    (r) =>
      r.status === RequestStatus.Accepted ||
      r.status === RequestStatus.Completed
  ).length

  return (
    <div className="min-h-[calc(100vh-4.25rem)] bg-slate-50/60 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#9F1239]">
              <span>{user.organisation || user.name}</span>
              {user.isVerified && (
                <BadgeCheck className="h-4 w-4 text-emerald-600" />
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-0.5">
              {t.charity.title}
            </h1>
            <p className="text-sm text-slate-500 mt-1">{t.charity.subtitle}</p>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
              </span>
              {locale === "ar" ? "مباشر" : "Live"}
            </span>

            <Button
              variant="outline"
              size="sm"
              onClick={() => loadData(false)}
              disabled={isLoadingData}
              className="w-fit border-slate-200 bg-white"
            >
              <RefreshCw
                className={`me-1.5 h-4 w-4 text-slate-600 ${
                  isLoadingData ? "animate-spin" : ""
                }`}
              />
              {locale === "ar" ? "تحديث القائمة" : "Refresh"}
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="p-5 border-slate-200 bg-white rounded-2xl">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-500">
                {t.charity.statAvailable}
              </p>
              <PackageCheck className="h-5 w-5 text-emerald-700" />
            </div>
            <p className="text-3xl font-extrabold text-emerald-800 mt-2">
              {availableNowCount}
            </p>
          </Card>

          <Card className="p-5 border-slate-200 bg-white rounded-2xl">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-500">
                {t.charity.statPending}
              </p>
              <Clock className="h-5 w-5 text-amber-600" />
            </div>
            <p className="text-3xl font-extrabold text-amber-600 mt-2">
              {pendingCount}
            </p>
          </Card>

          <Card className="p-5 border-slate-200 bg-white rounded-2xl">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-500">
                {t.charity.statApproved}
              </p>
              <CheckCircle2 className="h-5 w-5 text-[#9F1239]" />
            </div>
            <p className="text-3xl font-extrabold text-[#9F1239] mt-2">
              {approvedCount}
            </p>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="browse" className="w-full">
          <TabsList>
            <TabsTrigger value="browse">
              {t.charity.tabBrowse} ({availableNowCount})
            </TabsTrigger>
            <TabsTrigger value="requests">
              {t.charity.tabRequests} ({requests.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="browse" className="space-y-5">
            {urgentAvailableCount > 0 && (
              <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm font-medium">
                <Flame className="h-4 w-4 text-amber-600 shrink-0" />
                <span>
                  {locale === "ar"
                    ? `يوجد ${urgentAvailableCount} تبرّع بأولوية إنقاذ عاجلة — تم ترتيب القائمة تلقائياً حسب الأقرب لانتهاء الصلاحية.`
                    : `${urgentAvailableCount} listing(s) need urgent rescue — automatically prioritized by soonest expiry.`}
                </span>
              </div>
            )}

            {/* Search, Filters & Smart Sort */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-white p-4 rounded-2xl border border-slate-200">
              <div className="relative">
                <Search className="h-4 w-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.charity.searchPlaceholder}
                  className="ps-9"
                />
              </div>

              <Select
                value={categoryFilter}
                onValueChange={(value) => {
                  if (value) setCategoryFilter(String(value))
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>{selectedCategoryLabel}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">{t.categories.all}</SelectItem>
                    {FOOD_CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {getCategoryLabel(cat)}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>

              <Select
                value={governorateFilter}
                onValueChange={(value) => {
                  if (value) setGovernorateFilter(String(value))
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>{selectedGovernorateLabel}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">
                      {t.common.allGovernorates}
                    </SelectItem>
                    {JORDAN_GOVERNORATES.map((gov) => (
                      <SelectItem key={gov.value} value={gov.value}>
                        {locale === "ar" ? gov.ar : gov.en}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>

              <Select
                value={sortBy}
                onValueChange={(value) => {
                  if (value === "fefo" || value === "newest") setSortBy(value)
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>{selectedSortLabel}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="fefo">
                      {locale === "ar"
                        ? "الأولوية: الأقرب انتهاءً أولاً"
                        : "Priority: Soonest Expiring"}
                    </SelectItem>
                    <SelectItem value="newest">
                      {locale === "ar" ? "الأحدث نشراً" : "Newest Posted"}
                    </SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            {/* Results Counter & Grid/Map View Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-slate-600 font-medium">
                {locale === "ar"
                  ? `عرض ${filteredDonations.length} من أصل ${availableNowCount} تبرّع متاح`
                  : `Showing ${filteredDonations.length} of ${availableNowCount} available donations`}
              </p>

              <div className="inline-flex items-center rounded-xl bg-white border border-slate-200 p-1 shadow-xs">
                <Button
                  type="button"
                  size="sm"
                  variant={viewMode === "grid" ? "default" : "ghost"}
                  onClick={() => setViewMode("grid")}
                  className={
                    viewMode === "grid"
                      ? "h-8 px-3 bg-emerald-800 hover:bg-emerald-900 text-white font-semibold"
                      : "h-8 px-3 text-slate-600 hover:text-slate-900"
                  }
                >
                  <LayoutGrid className="h-4 w-4 me-1.5" />
                  {locale === "ar" ? "البطاقات" : "Cards"}
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant={viewMode === "map" ? "default" : "ghost"}
                  onClick={() => setViewMode("map")}
                  className={
                    viewMode === "map"
                      ? "h-8 px-3 bg-emerald-800 hover:bg-emerald-900 text-white font-semibold"
                      : "h-8 px-3 text-slate-600 hover:text-slate-900"
                  }
                >
                  <MapIcon className="h-4 w-4 me-1.5" />
                  {locale === "ar" ? "خريطة الأردن" : "Jordan Map"}
                </Button>
              </div>
            </div>

            {viewMode === "map" ? (
              <DonationsMap
                donations={filteredDonations}
                organisations={directory}
                requestedDonationIds={requestedDonationIds}
                requestingId={requestingId}
                onRequestDonation={handleRequestDonation}
              />
            ) : filteredDonations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 px-4 text-center rounded-2xl border border-dashed border-slate-300 bg-white">
                <Inbox className="h-12 w-12 text-slate-300 mb-3" />
                <h3 className="text-lg font-bold text-slate-900">
                  {t.charity.emptyTitle}
                </h3>
                <p className="text-sm text-slate-500 mt-1 max-w-md">
                  {t.charity.emptyDesc}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredDonations.map((donation) => {
                  const provider = directory[donation.providerId]
                  return (
                    <DonationCard
                      key={donation.id}
                      donation={donation}
                      providerName={provider?.organisation || provider?.name}
                      providerVerified={provider?.isVerified}
                      isCharityView
                      hasRequested={requestedDonationIds.has(donation.id)}
                      isRequesting={requestingId === donation.id}
                      onRequest={handleRequestDonation}
                    />
                  )
                })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="requests">
            <RequestList
              requests={requests}
              donationsMap={donationsMap}
              isCharityView
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}