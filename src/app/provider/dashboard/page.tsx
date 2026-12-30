"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import {
  Archive,
  BadgeCheck,
  CheckCircle2,
  Clock,
  Inbox,
  Package,
  Plus,
  RefreshCw,
  Sparkles,
} from "lucide-react"
import { toast } from "sonner"
import { useAuth } from "@/lib/auth-context"
import { useLanguage } from "@/lib/i18n"
import { useRealtimeSync } from "@/hooks/use-realtime-sync"
import {
  acceptRequestRpc,
  completeRequestRpc,
  createDonationDb,
  deleteDonationDb,
  fetchOrganisationDirectory,
  fetchProviderDonations,
  fetchProviderRequests,
  rejectRequestRpc,
  releaseAcceptedRequestRpc,
  syncExpiredDonationsRpc,
  updateDonationDb,
} from "@/lib/db"
import {
  Donation,
  DonationRequest,
  DonationStatus,
  OrganisationSummary,
  RequestStatus,
} from "@/types"
import { DonationCard } from "@/components/donations/DonationCard"
import { DonationFormDialog } from "@/components/donations/DonationFormDialog"
import { RequestList } from "@/components/requests/RequestList"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { DashboardSkeleton } from "@/components/ui/dashboard-skeleton"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function ProviderDashboardPage() {
  const { user, isLoading: authLoading } = useAuth()
  const { t, locale } = useLanguage()

  const [donations, setDonations] = useState<Donation[]>([])
  const [requests, setRequests] = useState<DonationRequest[]>([])
  const [directory, setDirectory] = useState<
    Record<string, OrganisationSummary>
  >({})
  const [isLoadingData, setIsLoadingData] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingDonation, setEditingDonation] = useState<Donation | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Donation | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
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

        const [myDonations, incomingRequests, orgs] = await Promise.all([
          fetchProviderDonations(user.id),
          fetchProviderRequests(user.id),
          fetchOrganisationDirectory(),
        ])
        setDonations(myDonations)
        setRequests(incomingRequests)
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

  const activeDonations = useMemo(() => {
    const now = new Date()
    return donations.filter(
      (d) =>
        (d.status === DonationStatus.Active ||
          d.status === DonationStatus.Accepted) &&
        new Date(d.expiryDate) > now
    )
  }, [donations])

  const archivedDonations = useMemo(() => {
    const activeIds = new Set(activeDonations.map((d) => d.id))
    return donations.filter((d) => !activeIds.has(d.id))
  }, [donations, activeDonations])

  const handleOpenCreate = () => {
    setEditingDonation(null)
    setIsDialogOpen(true)
  }

  const handleOpenEdit = (donation: Donation) => {
    setEditingDonation(donation)
    setIsDialogOpen(true)
  }

  const handleSaveDonation = async (donation: Donation) => {
    if (!user) return
    const payload = {
      title: donation.title,
      description: donation.description,
      category: donation.category,
      quantity: donation.quantity,
      estimatedWeightKg: donation.estimatedWeightKg ?? 5,
      location: donation.location,
      latitude: donation.latitude ?? null,
      longitude: donation.longitude ?? null,
      imageUrl: donation.imageUrl ?? null,
      expiryDate: String(donation.expiryDate),
    }

    if (editingDonation) {
      await updateDonationDb(editingDonation.id, payload)
      toast.success(
        locale === "ar"
          ? "تم تحديث بيانات التبرّع بنجاح."
          : "Donation updated successfully."
      )
    } else {
      await createDonationDb({ ...payload, providerId: user.id })
      toast.success(
        locale === "ar"
          ? "تم نشر التبرّع وهو متاح الآن للجمعيات الخيرية."
          : "Donation published and is now visible to charities."
      )
    }

    setEditingDonation(null)
    await loadData(false)
  }

  const handleRequestDelete = (donationId: string) => {
    const target = donationsMap[donationId]
    if (target) setDeleteTarget(target)
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    try {
      setIsDeleting(true)
      await deleteDonationDb(deleteTarget.id, deleteTarget.imageUrl)
      toast.success(
        locale === "ar"
          ? "تم حذف التبرّع بنجاح."
          : "Donation deleted successfully."
      )
      setDeleteTarget(null)
      await loadData(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.auth.genericError)
    } finally {
      setIsDeleting(false)
    }
  }

  const handleAcceptRequest = async (requestId: string) => {
    try {
      await acceptRequestRpc(requestId)
      toast.success(
        locale === "ar"
          ? "تم قبول الطلب وإرسال كود الاستلام للجمعية! اطلب الكود من المندوب عند التسليم."
          : "Request accepted and pickup code issued to the charity. Verify the code on handover."
      )
      await loadData(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.auth.genericError)
    }
  }

  const handleRejectRequest = async (requestId: string) => {
    try {
      await rejectRequestRpc(requestId)
      toast.success(
        locale === "ar" ? "تم رفض الطلب." : "Request has been rejected."
      )
      await loadData(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.auth.genericError)
    }
  }

  const handleCompleteRequest = async (
    requestId: string,
    pickupCode?: string
  ) => {
    try {
      await completeRequestRpc(requestId, pickupCode || "")
      toast.success(
        locale === "ar"
          ? "تم توثيق التسليم بنجاح! شكراً لفزعتك."
          : "Pickup verified and completed! Thank you for rescuing food."
      )
      await loadData(false)
    } catch (err) {
      toast.error(
        locale === "ar"
          ? "كود الاستلام غير صحيح، تأكد منه مع مندوب الجمعية."
          : err instanceof Error
            ? err.message
            : t.auth.genericError
      )
      throw err
    }
  }

  const handleConfirmRelease = async () => {
    if (!releaseTargetId) return
    try {
      setIsReleasing(true)
      const outcome = await releaseAcceptedRequestRpc(releaseTargetId)
      if (outcome === "expired") {
        toast.info(
          locale === "ar"
            ? "انتهت صلاحية التبرّع فتم نقله تلقائياً إلى الأرشيف."
            : "The donation had expired and was automatically archived."
        )
      } else {
        toast.success(
          locale === "ar"
            ? "تم فك الحجز وإعادة التبرّع متاحاً للجمعيات فوراً."
            : "Reservation released — the donation is available to charities again."
        )
      }
      setReleaseTargetId(null)
      await loadData(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.auth.genericError)
    } finally {
      setIsReleasing(false)
    }
  }

  if (
    authLoading ||
    (isLoadingData && donations.length === 0 && requests.length === 0)
  ) {
    return <DashboardSkeleton statsCount={4} />
  }

  if (!user) return null

  const activeCount = activeDonations.filter(
    (d) => d.status === DonationStatus.Active
  ).length
  const pendingRequestsCount = requests.filter(
    (r) => r.status === RequestStatus.Pending
  ).length
  const completedCount = requests.filter(
    (r) => r.status === RequestStatus.Completed
  ).length

  return (
    <div className="min-h-[calc(100vh-4.25rem)] bg-slate-50/60 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold text-emerald-800">
              <span>{user.organisation || user.name}</span>
              {user.isVerified && (
                <BadgeCheck className="h-4 w-4 text-emerald-600" />
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-0.5">
              {t.provider.title}
            </h1>
            <p className="text-sm text-slate-500 mt-1">{t.provider.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
              </span>
              {locale === "ar" ? "مباشر" : "Live"}
            </span>

            <Button
              variant="outline"
              size="icon"
              onClick={() => loadData(false)}
              disabled={isLoadingData}
              className="border-slate-200 bg-white"
              aria-label="Refresh"
            >
              <RefreshCw
                className={`h-4 w-4 text-slate-600 ${
                  isLoadingData ? "animate-spin" : ""
                }`}
              />
            </Button>
            <Button
              onClick={handleOpenCreate}
              className="bg-emerald-800 hover:bg-emerald-900 text-white shadow-xs font-semibold"
            >
              <Plus className="me-1.5 h-4 w-4" />
              {t.provider.postBtn}
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-5 border-slate-200 bg-white rounded-2xl">
            <div className="flex items-center justify-between">
              <p className="text-xs sm:text-sm font-semibold text-slate-500">
                {t.provider.statTotal}
              </p>
              <Package className="h-5 w-5 text-emerald-700" />
            </div>
            <p className="text-3xl font-extrabold text-slate-900 mt-2">
              {donations.length}
            </p>
          </Card>

          <Card className="p-5 border-slate-200 bg-white rounded-2xl">
            <div className="flex items-center justify-between">
              <p className="text-xs sm:text-sm font-semibold text-slate-500">
                {t.provider.statActive}
              </p>
              <Sparkles className="h-5 w-5 text-emerald-600" />
            </div>
            <p className="text-3xl font-extrabold text-emerald-800 mt-2">
              {activeCount}
            </p>
          </Card>

          <Card className="p-5 border-slate-200 bg-white rounded-2xl">
            <div className="flex items-center justify-between">
              <p className="text-xs sm:text-sm font-semibold text-slate-500">
                {t.provider.statPending}
              </p>
              <Clock className="h-5 w-5 text-amber-600" />
            </div>
            <p className="text-3xl font-extrabold text-amber-600 mt-2">
              {pendingRequestsCount}
            </p>
          </Card>

          <Card className="p-5 border-slate-200 bg-white rounded-2xl">
            <div className="flex items-center justify-between">
              <p className="text-xs sm:text-sm font-semibold text-slate-500">
                {t.provider.statCompleted}
              </p>
              <CheckCircle2 className="h-5 w-5 text-[#9F1239]" />
            </div>
            <p className="text-3xl font-extrabold text-[#9F1239] mt-2">
              {completedCount}
            </p>
          </Card>
        </div>

        {/* Tabs: Active Donations | Requests | Archive */}
        <Tabs defaultValue="donations" className="w-full">
          <TabsList>
            <TabsTrigger value="donations">
              {locale === "ar" ? "تبرعاتي النشطة" : "Active Listings"} (
              {activeDonations.length})
            </TabsTrigger>
            <TabsTrigger value="requests">
              {t.provider.tabRequests} ({requests.length})
            </TabsTrigger>
            <TabsTrigger value="archive">
              {locale === "ar" ? "الأرشيف" : "Archive"} (
              {archivedDonations.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="donations">
            {activeDonations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 px-4 text-center rounded-2xl border border-dashed border-slate-300 bg-white">
                <Inbox className="h-12 w-12 text-slate-300 mb-3" />
                <h3 className="text-lg font-bold text-slate-900">
                  {t.provider.emptyTitle}
                </h3>
                <p className="text-sm text-slate-500 mt-1 max-w-md">
                  {t.provider.emptyDesc}
                </p>
                <Button
                  onClick={handleOpenCreate}
                  className="mt-5 bg-emerald-800 hover:bg-emerald-900 text-white font-semibold"
                >
                  <Plus className="me-1.5 h-4 w-4" />
                  {t.provider.firstBtn}
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {activeDonations.map((donation) => (
                  <DonationCard
                    key={donation.id}
                    donation={donation}
                    onEdit={handleOpenEdit}
                    onDelete={handleRequestDelete}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="requests">
            <RequestList
              requests={requests}
              donationsMap={donationsMap}
              usersMap={directory}
              onAccept={handleAcceptRequest}
              onReject={handleRejectRequest}
              onComplete={handleCompleteRequest}
              onRelease={(id) => setReleaseTargetId(id)}
            />
          </TabsContent>

          <TabsContent value="archive">
            {archivedDonations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-14 px-4 text-center rounded-2xl border border-dashed border-slate-300 bg-white">
                <Archive className="h-10 w-10 text-slate-300 mb-2.5" />
                <p className="text-sm font-medium text-slate-500">
                  {locale === "ar"
                    ? "الأرشيف فارغ حالياً — التبرعات المكتملة أو المنتهية تنتقل هنا تلقائياً."
                    : "Your archive is empty — completed and expired donations move here automatically."}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {archivedDonations.map((donation) => (
                  <DonationCard
                    key={donation.id}
                    donation={donation}
                    onDelete={handleRequestDelete}
                  />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        <DonationFormDialog
          isOpen={isDialogOpen}
          onClose={() => {
            setIsDialogOpen(false)
            setEditingDonation(null)
          }}
          onSave={handleSaveDonation}
          providerId={user.id}
          initialDonation={editingDonation}
        />

        <ConfirmDialog
          isOpen={Boolean(deleteTarget)}
          title={
            locale === "ar" ? "تأكيد حذف التبرّع" : "Confirm Delete Donation"
          }
          description={
            locale === "ar"
              ? `هل أنت متأكد من حذف تبرّع "${deleteTarget?.title ?? ""}"؟ لا يمكن التراجع عن هذا الإجراء.`
              : `Are you sure you want to delete "${deleteTarget?.title ?? ""}"? This action cannot be undone.`
          }
          confirmLabel={t.common.delete}
          cancelLabel={t.common.cancel}
          variant="danger"
          isLoading={isDeleting}
          onConfirm={handleConfirmDelete}
          onClose={() => setDeleteTarget(null)}
        />

        <ConfirmDialog
          isOpen={Boolean(releaseTargetId)}
          title={
            locale === "ar"
              ? "فك الحجز وإعادة التبرّع للمتاح"
              : "Release Stalled Reservation"
          }
          description={
            locale === "ar"
              ? "سيتم إلغاء كود الاستلام الحالي وإرجاع التبرّع متاحاً فوراً لباقي الجمعيات الخيرية. هل تريد المتابعة؟"
              : "This will void the current pickup code and immediately relist the food for other charities. Continue?"
          }
          confirmLabel={
            locale === "ar" ? "نعم، فك الحجز" : "Yes, Release Food"
          }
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