"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import {
  BadgeCheck,
  Ban,
  Building2,
  CheckCircle2,
  Download,
  History,
  Inbox,
  Loader2,
  Mail,
  Megaphone,
  Package,
  RefreshCw,
  Scale,
  Search,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react"
import { toast } from "sonner"
import { useAuth } from "@/lib/auth-context"
import { useLanguage } from "@/lib/i18n"
import { useRealtimeSync } from "@/hooks/use-realtime-sync"
import {
  adminDeleteDonationDb,
  fetchAllDonations,
  fetchAllProfilesAdmin,
  fetchAllRequestsAdmin,
  fetchAuditLogsAdmin,
  fetchPlatformAnnouncement,
  releaseAcceptedRequestRpc,
  setUserSuspensionAdmin,
  setUserVerificationAdmin,
  syncExpiredDonationsRpc,
} from "@/lib/db"
import { exportToCsv } from "@/lib/export-csv"
import {
  AuditLog,
  Donation,
  DonationRequest,
  DonationStatus,
  PlatformAnnouncement,
  RequestStatus,
  Role,
  User,
} from "@/types"
import { DonationCard } from "@/components/donations/DonationCard"
import { RequestList } from "@/components/requests/RequestList"
import { AdminAnalyticsPanel } from "@/components/admin/AdminAnalyticsPanel"
import { AdminAnnouncementCard } from "@/components/admin/AdminAnnouncementCard"
import { AdminAuditLogList } from "@/components/admin/AdminAuditLogList"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { DashboardSkeleton } from "@/components/ui/dashboard-skeleton"
import { Badge } from "@/components/ui/badge"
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

const roleBadgeStyles: Record<Role, string> = {
  [Role.Provider]: "bg-emerald-100 text-emerald-800 border-emerald-200",
  [Role.Charity]: "bg-amber-100 text-amber-800 border-amber-200",
  [Role.Admin]: "bg-slate-800 text-white border-slate-700",
}

export default function AdminDashboardPage() {
  const { user, isLoading: authLoading } = useAuth()
  const { t, locale, getCategoryLabel, getStatusLabel } = useLanguage()

  const [activeTab, setActiveTab] = useState("overview")
  const [profiles, setProfiles] = useState<User[]>([])
  const [donations, setDonations] = useState<Donation[]>([])
  const [requests, setRequests] = useState<DonationRequest[]>([])
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([])
  const [announcement, setAnnouncement] = useState<PlatformAnnouncement>({
    enabled: false,
    ar: "",
    en: "",
    type: "info",
  })

  const [isLoadingData, setIsLoadingData] = useState(true)
  const [verifyingId, setVerifyingId] = useState<string | null>(null)

  // Filters
  const [userSearch, setUserSearch] = useState("")
  const [userRoleFilter, setUserRoleFilter] = useState("all")
  const [userStatusFilter, setUserStatusFilter] = useState("all")
  const [donationSearch, setDonationSearch] = useState("")
  const [donationStatusFilter, setDonationStatusFilter] = useState("all")
  const [requestStatusFilter, setRequestStatusFilter] = useState("all")

  // Confirmation Dialog States
  const [deleteTarget, setDeleteTarget] = useState<Donation | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [suspendTarget, setSuspendTarget] = useState<User | null>(null)
  const [isSuspending, setIsSuspending] = useState(false)
  const [releaseTargetId, setReleaseTargetId] = useState<string | null>(null)
  const [isReleasing, setIsReleasing] = useState(false)

  const loadData = useCallback(
    async (silent = false) => {
      if (!user) return
      try {
        if (!silent) {
          setIsLoadingData(true)
          await syncExpiredDonationsRpc()
        }

        const [
          allProfiles,
          allDonations,
          allRequests,
          logs,
          currentAnnouncement,
        ] = await Promise.all([
          fetchAllProfilesAdmin(),
          fetchAllDonations(),
          fetchAllRequestsAdmin(),
          fetchAuditLogsAdmin(80),
          fetchPlatformAnnouncement(),
        ])

        setProfiles(allProfiles)
        setDonations(allDonations)
        setRequests(allRequests)
        setAuditLogs(logs)
        setAnnouncement(currentAnnouncement)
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
    tables: ["donations", "donation_requests", "platform_settings"],
    enabled: Boolean(user),
    onChange: () => {
      loadData(true)
    },
  })

  const profilesMap = useMemo(() => {
    const map: Record<string, User> = {}
    profiles.forEach((p) => {
      map[p.id] = p
    })
    return map
  }, [profiles])

  const donationsMap = useMemo(() => {
    const map: Record<string, Donation> = {}
    donations.forEach((d) => {
      map[d.id] = d
    })
    return map
  }, [donations])

  const filteredProfiles = useMemo(() => {
    const q = userSearch.trim().toLowerCase()
    return profiles.filter((p) => {
      if (userRoleFilter !== "all" && p.role !== userRoleFilter) return false
      if (
        userStatusFilter === "pending" &&
        (p.isVerified || p.role === Role.Admin || p.isSuspended)
      ) {
        return false
      }
      if (userStatusFilter === "verified" && !p.isVerified) return false
      if (userStatusFilter === "suspended" && !p.isSuspended) return false
      if (!q) return true
      return (
        p.name.toLowerCase().includes(q) ||
        (p.organisation || "").toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q)
      )
    })
  }, [profiles, userSearch, userRoleFilter, userStatusFilter])

  const filteredDonations = useMemo(() => {
    const q = donationSearch.trim().toLowerCase()
    return donations.filter((d) => {
      if (donationStatusFilter !== "all" && d.status !== donationStatusFilter) {
        return false
      }
      if (!q) return true
      const providerOrg =
        profilesMap[d.providerId]?.organisation?.toLowerCase() || ""
      return (
        d.title.toLowerCase().includes(q) ||
        d.location.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        providerOrg.includes(q)
      )
    })
  }, [donations, donationSearch, donationStatusFilter, profilesMap])

  const filteredRequests = useMemo(() => {
    return requests.filter(
      (r) => requestStatusFilter === "all" || r.status === requestStatusFilter
    )
  }, [requests, requestStatusFilter])

  // Human-readable labels for Select triggers
  const userRoleLabels: Record<string, string> = {
    all: locale === "ar" ? "كل الأدوار" : "All Roles",
    [Role.Provider]: t.nav.roles.provider,
    [Role.Charity]: t.nav.roles.charity,
    [Role.Admin]: t.nav.roles.admin,
  }

  const userStatusLabels: Record<string, string> = {
    all: locale === "ar" ? "كل الحالات" : "All Statuses",
    pending: locale === "ar" ? "بانتظار التوثيق" : "Pending Verification",
    verified: t.common.verified,
    suspended: locale === "ar" ? "مجمّد / موقوف" : "Suspended",
  }

  const donationStatusLabel =
    donationStatusFilter === "all"
      ? locale === "ar"
        ? "كل الحالات"
        : "All Statuses"
      : getStatusLabel(donationStatusFilter)

  const requestStatusLabel =
    requestStatusFilter === "all"
      ? locale === "ar"
        ? "كل الطلبات"
        : "All Requests"
      : getStatusLabel(requestStatusFilter)

  const handleToggleVerify = async (target: User) => {
    try {
      setVerifyingId(target.id)
      const nextValue = !target.isVerified
      await setUserVerificationAdmin(target.id, nextValue)
      toast.success(
        locale === "ar"
          ? nextValue
            ? `تم توثيق حساب "${target.organisation || target.name}" بنجاح.`
            : `تم إلغاء توثيق "${target.organisation || target.name}".`
          : nextValue
            ? `Verified "${target.organisation || target.name}" successfully.`
            : `Revoked verification for "${target.organisation || target.name}".`
      )
      await loadData(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.auth.genericError)
    } finally {
      setVerifyingId(null)
    }
  }

  const handleConfirmSuspend = async () => {
    if (!suspendTarget) return
    try {
      setIsSuspending(true)
      const nextSuspended = !suspendTarget.isSuspended
      await setUserSuspensionAdmin(suspendTarget.id, nextSuspended)
      toast.success(
        locale === "ar"
          ? nextSuspended
            ? `تم تجميد حساب "${suspendTarget.organisation || suspendTarget.name}" ومنع دخوله فوراً.`
            : `تم فك التجميد عن "${suspendTarget.organisation || suspendTarget.name}".`
          : nextSuspended
            ? `Suspended "${suspendTarget.organisation || suspendTarget.name}" immediately.`
            : `Restored access for "${suspendTarget.organisation || suspendTarget.name}".`
      )
      setSuspendTarget(null)
      await loadData(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.auth.genericError)
    } finally {
      setIsSuspending(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    try {
      setIsDeleting(true)
      await adminDeleteDonationDb(deleteTarget.id, deleteTarget.imageUrl)
      toast.success(
        locale === "ar"
          ? "تمت إزالة التبرّع وتوثيق العملية في سجل الرقابة."
          : "Donation removed and logged in the security audit trail."
      )
      setDeleteTarget(null)
      await loadData(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.auth.genericError)
    } finally {
      setIsDeleting(false)
    }
  }

  const handleConfirmRelease = async () => {
    if (!releaseTargetId) return
    try {
      setIsReleasing(true)
      const outcome = await releaseAcceptedRequestRpc(releaseTargetId)
      toast.success(
        outcome === "expired"
          ? locale === "ar"
            ? "انتهت صلاحية التبرّع فتمت أرشفته تلقائياً."
            : "Donation expired and was automatically archived."
          : locale === "ar"
            ? "تم فك الحجز العالق وإرجاع التبرّع متاحاً للجمعيات."
            : "Stalled reservation released — food is live again."
      )
      setReleaseTargetId(null)
      await loadData(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.auth.genericError)
    } finally {
      setIsReleasing(false)
    }
  }

  const handleExportDonationsCsv = () => {
    const headers =
      locale === "ar"
        ? [
            "العنوان",
            "التصنيف",
            "الكمية",
            "الوزن (كغم)",
            "الموقع",
            "الحالة",
            "المزوّد",
            "تاريخ الانتهاء",
          ]
        : [
            "Title",
            "Category",
            "Quantity",
            "Weight (kg)",
            "Location",
            "Status",
            "Provider",
            "Expiry Date",
          ]

    const rows = donations.map((d) => {
      const provider = profilesMap[d.providerId]
      return [
        d.title,
        getCategoryLabel(d.category),
        d.quantity,
        d.estimatedWeightKg ?? 5,
        d.location,
        getStatusLabel(d.status),
        provider?.organisation || provider?.name || "—",
        new Date(d.expiryDate).toISOString().split("T")[0],
      ]
    })

    const dateStamp = new Date().toISOString().split("T")[0]
    exportToCsv(`faza-donations-${dateStamp}.csv`, headers, rows)
    toast.success(
      locale === "ar"
        ? "تم تحميل تقرير التبرعات بصيغة Excel/CSV."
        : "Donations CSV report downloaded."
    )
  }

  const handleExportUsersCsv = () => {
    const headers =
      locale === "ar"
        ? ["الجهة", "الاسم", "البريد الإلكتروني", "الدور", "موثّق", "مجمّد"]
        : ["Organisation", "Name", "Email", "Role", "Verified", "Suspended"]

    const rows = profiles.map((p) => [
      p.organisation || p.name,
      p.name,
      p.email,
      t.nav.roles[p.role],
      p.isVerified
        ? locale === "ar"
          ? "نعم"
          : "Yes"
        : locale === "ar"
          ? "لا"
          : "No",
      p.isSuspended
        ? locale === "ar"
          ? "نعم"
          : "Yes"
        : locale === "ar"
          ? "لا"
          : "No",
    ])

    const dateStamp = new Date().toISOString().split("T")[0]
    exportToCsv(`faza-organisations-${dateStamp}.csv`, headers, rows)
    toast.success(
      locale === "ar"
        ? "تم تحميل تقرير الجهات المسجّلة بصيغة Excel/CSV."
        : "Organisations CSV report downloaded."
    )
  }

  if (authLoading || (isLoadingData && profiles.length === 0)) {
    return <DashboardSkeleton statsCount={4} />
  }

  if (!user) return null

  const completedCount = requests.filter(
    (r) => r.status === RequestStatus.Completed
  ).length
  const rescuedKg = donations
    .filter((d) => d.status === DonationStatus.Completed)
    .reduce((sum, d) => sum + Number(d.estimatedWeightKg ?? 5), 0)
  const pendingVerificationCount = profiles.filter(
    (p) => p.role !== Role.Admin && !p.isVerified && !p.isSuspended
  ).length

  return (
    <div className="min-h-[calc(100vh-4.25rem)] bg-slate-50/60 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header & Export Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-slate-200/70 px-2.5 py-1 rounded-full mb-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-800" />
              <span>
                {locale === "ar"
                  ? "غرفة عمليات فزعة"
                  : "Faz'a Operations Control Center"}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {t.admin.title}
            </h1>
            <p className="text-sm text-slate-500 mt-1">{t.admin.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
              onClick={handleExportDonationsCsv}
              className="border-slate-200 bg-white text-slate-700"
            >
              <Download className="me-1.5 h-4 w-4 text-emerald-700" />
              {locale === "ar" ? "تقرير التبرعات CSV" : "Donations CSV"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportUsersCsv}
              className="border-slate-200 bg-white text-slate-700"
            >
              <Download className="me-1.5 h-4 w-4 text-amber-600" />
              {locale === "ar" ? "تقرير الجهات CSV" : "Users CSV"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadData(false)}
              disabled={isLoadingData}
              className="border-slate-200 bg-white"
            >
              <RefreshCw
                className={`me-1.5 h-4 w-4 text-slate-600 ${
                  isLoadingData ? "animate-spin" : ""
                }`}
              />
              {locale === "ar" ? "تحديث" : "Refresh"}
            </Button>
          </div>
        </div>

        {/* Top KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-5 border-slate-200 bg-white rounded-2xl">
            <div className="flex items-center justify-between">
              <p className="text-xs sm:text-sm font-semibold text-slate-500">
                {t.admin.statUsers}
              </p>
              <Users className="h-5 w-5 text-slate-700" />
            </div>
            <p className="text-3xl font-extrabold text-slate-900 mt-2">
              {profiles.length}
            </p>
            {pendingVerificationCount > 0 && (
              <p className="text-xs font-semibold text-amber-700 mt-1">
                {pendingVerificationCount}{" "}
                {locale === "ar" ? "بانتظار التوثيق" : "awaiting verification"}
              </p>
            )}
          </Card>

          <Card className="p-5 border-slate-200 bg-white rounded-2xl">
            <div className="flex items-center justify-between">
              <p className="text-xs sm:text-sm font-semibold text-slate-500">
                {t.admin.statDonations}
              </p>
              <Package className="h-5 w-5 text-emerald-700" />
            </div>
            <p className="text-3xl font-extrabold text-emerald-800 mt-2">
              {donations.length}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {donations.filter((d) => d.status === DonationStatus.Active).length}{" "}
              {locale === "ar" ? "متاح حالياً" : "active now"}
            </p>
          </Card>

          <Card className="p-5 border-slate-200 bg-white rounded-2xl">
            <div className="flex items-center justify-between">
              <p className="text-xs sm:text-sm font-semibold text-slate-500">
                {locale === "ar" ? "طعام تم إنقاذه" : "Food Rescued"}
              </p>
              <Scale className="h-5 w-5 text-amber-600" />
            </div>
            <p className="text-3xl font-extrabold text-amber-600 mt-2">
              {rescuedKg}{" "}
              <span className="text-base font-bold">
                {locale === "ar" ? "كغم" : "kg"}
              </span>
            </p>
            <p className="text-xs text-slate-500 mt-1">
              ~{Math.round(rescuedKg * 2.5)}{" "}
              {locale === "ar" ? "وجبة تقديرية" : "est. meals"}
            </p>
          </Card>

          <Card className="p-5 border-slate-200 bg-white rounded-2xl">
            <div className="flex items-center justify-between">
              <p className="text-xs sm:text-sm font-semibold text-slate-500">
                {t.admin.statCompleted}
              </p>
              <CheckCircle2 className="h-5 w-5 text-[#9F1239]" />
            </div>
            <p className="text-3xl font-extrabold text-[#9F1239] mt-2">
              {completedCount}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {requests.length}{" "}
              {locale === "ar" ? "إجمالي الطلبات" : "total requests"}
            </p>
          </Card>
        </div>

        {/* Control Center Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="flex flex-wrap h-auto gap-1 p-1">
            <TabsTrigger value="overview" className="gap-1.5">
              <TrendingUp className="h-3.5 w-3.5" />
              {locale === "ar" ? "التحليلات والأثر" : "Analytics"}
            </TabsTrigger>
            <TabsTrigger value="users">
              {t.admin.tabUsers} ({profiles.length})
            </TabsTrigger>
            <TabsTrigger value="donations">
              {t.admin.tabDonations} ({donations.length})
            </TabsTrigger>
            <TabsTrigger value="requests">
              {t.admin.tabRequests} ({requests.length})
            </TabsTrigger>
            <TabsTrigger value="audit" className="gap-1.5">
              <History className="h-3.5 w-3.5" />
              {locale === "ar" ? "سجل الأمان" : "Audit Log"} ({auditLogs.length})
            </TabsTrigger>
            <TabsTrigger value="broadcast" className="gap-1.5">
              <Megaphone className="h-3.5 w-3.5" />
              {locale === "ar" ? "الإعلان الديناميكي" : "Broadcast"}
            </TabsTrigger>
          </TabsList>

          {/* 1. Analytics & Impact */}
          <TabsContent value="overview">
            <AdminAnalyticsPanel
              donations={donations}
              requests={requests}
              profiles={profiles}
              onJumpToTab={setActiveTab}
            />
          </TabsContent>

          {/* 2. Users Moderation */}
          <TabsContent value="users" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-white p-4 rounded-2xl border border-slate-200">
              <div className="relative md:col-span-6">
                <Search className="h-4 w-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                <Input
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder={
                    locale === "ar"
                      ? "ابحث بالاسم أو اسم الجهة أو البريد الإلكتروني..."
                      : "Search by name, organisation, or email..."
                  }
                  className="ps-9"
                />
              </div>

              <div className="md:col-span-3">
                <Select
                  value={userRoleFilter}
                  onValueChange={(v) => v && setUserRoleFilter(String(v))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {userRoleLabels[userRoleFilter] || userRoleLabels.all}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="all">{userRoleLabels.all}</SelectItem>
                      <SelectItem value={Role.Provider}>
                        {t.nav.roles.provider}
                      </SelectItem>
                      <SelectItem value={Role.Charity}>
                        {t.nav.roles.charity}
                      </SelectItem>
                      <SelectItem value={Role.Admin}>
                        {t.nav.roles.admin}
                      </SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="md:col-span-3">
                <Select
                  value={userStatusFilter}
                  onValueChange={(v) => v && setUserStatusFilter(String(v))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {userStatusLabels[userStatusFilter] ||
                        userStatusLabels.all}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="all">
                        {userStatusLabels.all}
                      </SelectItem>
                      <SelectItem value="pending">
                        {userStatusLabels.pending}
                      </SelectItem>
                      <SelectItem value="verified">
                        {userStatusLabels.verified}
                      </SelectItem>
                      <SelectItem value="suspended">
                        {userStatusLabels.suspended}
                      </SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {filteredProfiles.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center rounded-2xl border border-dashed border-slate-300 bg-white">
                <Inbox className="h-10 w-10 text-slate-300 mb-2" />
                <p className="text-sm text-slate-500">
                  {locale === "ar"
                    ? "لا توجد حسابات مطابقة للبحث."
                    : "No matching accounts found."}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredProfiles.map((profile) => {
                  const isBusy = verifyingId === profile.id
                  return (
                    <div
                      key={profile.id}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl border bg-white shadow-xs ${
                        profile.isSuspended
                          ? "border-red-200 bg-red-50/30"
                          : "border-slate-200"
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900">
                            {profile.organisation || profile.name}
                          </span>
                          <Badge className={roleBadgeStyles[profile.role]}>
                            {t.nav.roles[profile.role]}
                          </Badge>
                          {profile.isSuspended ? (
                            <Badge className="bg-red-100 text-red-800 border-red-200 flex items-center gap-1">
                              <Ban className="h-3.5 w-3.5" />
                              {locale === "ar" ? "حساب مجمّد" : "Suspended"}
                            </Badge>
                          ) : profile.isVerified ? (
                            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 flex items-center gap-1">
                              <BadgeCheck className="h-3.5 w-3.5" />
                              {t.common.verified}
                            </Badge>
                          ) : (
                            <Badge className="bg-amber-50 text-amber-800 border-amber-200">
                              {t.common.unverified}
                            </Badge>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                          <span className="flex items-center gap-1">
                            <Building2 className="h-3.5 w-3.5" />
                            {profile.name}
                          </span>
                          <span className="flex items-center gap-1" dir="ltr">
                            <Mail className="h-3.5 w-3.5" />
                            {profile.email}
                          </span>
                        </div>
                      </div>

                      {profile.role !== Role.Admin && (
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <Button
                            size="sm"
                            variant={profile.isVerified ? "outline" : "default"}
                            disabled={isBusy || Boolean(profile.isSuspended)}
                            onClick={() => handleToggleVerify(profile)}
                            className={
                              profile.isVerified
                                ? "border-slate-300 text-slate-700 hover:bg-slate-50"
                                : "bg-emerald-800 hover:bg-emerald-900 text-white font-semibold"
                            }
                          >
                            {isBusy && (
                              <Loader2 className="me-1.5 h-3.5 w-3.5 animate-spin" />
                            )}
                            {profile.isVerified
                              ? t.admin.unverifyBtn
                              : t.admin.verifyBtn}
                          </Button>

                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSuspendTarget(profile)}
                            className={
                              profile.isSuspended
                                ? "border-emerald-300 text-emerald-800 hover:bg-emerald-50"
                                : "border-red-200 text-red-700 hover:bg-red-50"
                            }
                          >
                            {profile.isSuspended ? (
                              <>
                                <UserCheck className="me-1.5 h-3.5 w-3.5" />
                                {locale === "ar" ? "فك التجميد" : "Restore"}
                              </>
                            ) : (
                              <>
                                <Ban className="me-1.5 h-3.5 w-3.5" />
                                {locale === "ar" ? "تجميد" : "Suspend"}
                              </>
                            )}
                          </Button>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </TabsContent>

          {/* 3. All Donations */}
          <TabsContent value="donations" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-white p-4 rounded-2xl border border-slate-200">
              <div className="relative md:col-span-8">
                <Search className="h-4 w-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                <Input
                  value={donationSearch}
                  onChange={(e) => setDonationSearch(e.target.value)}
                  placeholder={
                    locale === "ar"
                      ? "ابحث بعنوان التبرّع أو المحافظة أو اسم المزوّد..."
                      : "Search by donation title, location, or provider..."
                  }
                  className="ps-9"
                />
              </div>

              <div className="md:col-span-4">
                <Select
                  value={donationStatusFilter}
                  onValueChange={(v) => v && setDonationStatusFilter(String(v))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>{donationStatusLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="all">
                        {locale === "ar" ? "كل الحالات" : "All Statuses"}
                      </SelectItem>
                      <SelectItem value={DonationStatus.Active}>
                        {getStatusLabel("active")}
                      </SelectItem>
                      <SelectItem value={DonationStatus.Accepted}>
                        {getStatusLabel("accepted")}
                      </SelectItem>
                      <SelectItem value={DonationStatus.Completed}>
                        {getStatusLabel("completed")}
                      </SelectItem>
                      <SelectItem value={DonationStatus.Expired}>
                        {getStatusLabel("expired")}
                      </SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {filteredDonations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-14 text-center rounded-2xl border border-dashed border-slate-300 bg-white">
                <Inbox className="h-10 w-10 text-slate-300 mb-2" />
                <p className="text-sm text-slate-500">{t.provider.emptyTitle}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredDonations.map((donation) => {
                  const provider = profilesMap[donation.providerId]
                  return (
                    <DonationCard
                      key={donation.id}
                      donation={donation}
                      providerName={provider?.organisation || provider?.name}
                      providerVerified={provider?.isVerified}
                      onDelete={(id) => {
                        const target = donationsMap[id]
                        if (target) setDeleteTarget(target)
                      }}
                    />
                  )
                })}
              </div>
            )}
          </TabsContent>

          {/* 4. All Requests */}
          <TabsContent value="requests" className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
              <p className="text-xs sm:text-sm font-medium text-slate-600">
                {locale === "ar"
                  ? "يمكنك متابعة جميع الطلبات وفك أي حجز عالق لإعادة الوجبة لجمعية أخرى."
                  : "Monitor all pickup requests and force-release stalled reservations."}
              </p>
              <div className="w-full sm:w-48 shrink-0">
                <Select
                  value={requestStatusFilter}
                  onValueChange={(v) => v && setRequestStatusFilter(String(v))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>{requestStatusLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="all">
                        {locale === "ar" ? "كل الطلبات" : "All Requests"}
                      </SelectItem>
                      <SelectItem value={RequestStatus.Pending}>
                        {getStatusLabel("pending")}
                      </SelectItem>
                      <SelectItem value={RequestStatus.Accepted}>
                        {getStatusLabel("accepted")}
                      </SelectItem>
                      <SelectItem value={RequestStatus.Completed}>
                        {getStatusLabel("completed")}
                      </SelectItem>
                      <SelectItem value={RequestStatus.Rejected}>
                        {getStatusLabel("rejected")}
                      </SelectItem>
                      <SelectItem value={RequestStatus.Expired}>
                        {getStatusLabel("expired")}
                      </SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <RequestList
              requests={filteredRequests}
              donationsMap={donationsMap}
              usersMap={profilesMap}
              onRelease={(id) => setReleaseTargetId(id)}
            />
          </TabsContent>

          {/* 5. Immutable Security Audit Log */}
          <TabsContent value="audit">
            <AdminAuditLogList logs={auditLogs} profilesMap={profilesMap} />
          </TabsContent>

          {/* 6. Dynamic Platform Announcement */}
          <TabsContent value="broadcast">
            <AdminAnnouncementCard
              initialAnnouncement={announcement}
              onSaved={() => loadData(true)}
            />
          </TabsContent>
        </Tabs>

        {/* Confirm Delete Donation */}
        <ConfirmDialog
          isOpen={Boolean(deleteTarget)}
          title={
            locale === "ar"
              ? "تأكيد إزالة التبرّع"
              : "Confirm Remove Donation"
          }
          description={
            locale === "ar"
              ? `هل أنت متأكد من إزالة تبرّع "${deleteTarget?.title ?? ""}"؟ سيتم حذف الصورة المرتبطة وتوثيق العملية في سجل الأمان.`
              : `Remove "${deleteTarget?.title ?? ""}" from the platform? Its photo will be deleted and this action will be recorded in the audit log.`
          }
          confirmLabel={t.common.delete}
          cancelLabel={t.common.cancel}
          variant="danger"
          isLoading={isDeleting}
          onConfirm={handleConfirmDelete}
          onClose={() => setDeleteTarget(null)}
        />

        {/* Confirm Suspend / Restore User */}
        <ConfirmDialog
          isOpen={Boolean(suspendTarget)}
          title={
            suspendTarget?.isSuspended
              ? locale === "ar"
                ? "فك تجميد الحساب"
                : "Restore Suspended Account"
              : locale === "ar"
                ? "تجميد الحساب المخالف"
                : "Suspend Account"
          }
          description={
            suspendTarget?.isSuspended
              ? locale === "ar"
                ? `سيتمكن حساب "${suspendTarget.organisation || suspendTarget.name}" من تسجيل الدخول واستخدام المنصة مجدداً.`
                : `"${suspendTarget.organisation || suspendTarget.name}" will regain access to the platform.`
              : locale === "ar"
                ? `سيتم منع "${suspendTarget?.organisation || suspendTarget?.name || ""}" من الدخول أو نشر التبرعات أو تقديم الطلبات فوراً مع الاحتفاظ بسجله التاريخي.`
                : `"${suspendTarget?.organisation || suspendTarget?.name || ""}" will be immediately blocked from signing in, posting, or requesting food while preserving historical records.`
          }
          confirmLabel={
            suspendTarget?.isSuspended
              ? locale === "ar"
                ? "نعم، فك التجميد"
                : "Yes, Restore"
              : locale === "ar"
                ? "نعم، جمّد الحساب"
                : "Yes, Suspend"
          }
          cancelLabel={t.common.cancel}
          variant={suspendTarget?.isSuspended ? "primary" : "danger"}
          isLoading={isSuspending}
          onConfirm={handleConfirmSuspend}
          onClose={() => setSuspendTarget(null)}
        />

        {/* Confirm Force Release Stalled Reservation */}
        <ConfirmDialog
          isOpen={Boolean(releaseTargetId)}
          title={
            locale === "ar"
              ? "فك الحجز العالق وإعادة التبرّع للمتاح"
              : "Force Release Stalled Reservation"
          }
          description={
            locale === "ar"
              ? "سيتم إلغاء كود الاستلام الحالي وإرجاع الطعام متاحاً فوراً لجمعيات أخرى قبل انتهاء صلاحيته."
              : "This will void the current pickup code and immediately relist the food for other charities."
          }
          confirmLabel={locale === "ar" ? "نعم، فك الحجز" : "Yes, Release"}
          cancelLabel={t.common.cancel}
          variant="primary"
          isLoading={isReleasing}
          onConfirm={handleConfirmRelease}
          onClose={() => setReleaseTargetId(null)}
        />
      </div>
    </div>
  )
}