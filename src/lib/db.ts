import { createClient } from "@/lib/supabase/client"
import {
  AnnouncementType,
  AuditLog,
  Donation,
  DonationRequest,
  DonationStatus,
  OrganisationSummary,
  PlatformAnnouncement,
  RequestStatus,
  Role,
  User,
} from "@/types"

const DONATION_BUCKET = "donation-images"
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024 // 5MB
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"]

interface DonationRow {
  id: string
  title: string
  description: string
  category: string
  quantity: string
  estimated_weight_kg: number
  location: string
  latitude: number | null
  longitude: number | null
  image_url: string | null
  expiry_date: string
  status: string
  provider_id: string
  created_at: string
}

interface RequestRow {
  id: string
  donation_id: string
  requester_id: string
  status: string
  pickup_code: string | null
  created_at: string
  completed_at: string | null
}

interface DirectoryRow {
  id: string
  name: string
  organisation: string
  role: string
  is_verified: boolean
}

interface ProfileRow {
  id: string
  name: string
  email: string
  role: string
  organisation: string
  is_verified: boolean
  is_suspended: boolean
  created_at: string
}

interface AuditLogRow {
  id: string
  actor_id: string | null
  action: string
  target_type: string
  target_id: string | null
  details: Record<string, unknown> | null
  created_at: string
}

function mapDonation(row: DonationRow): Donation {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    quantity: row.quantity,
    estimatedWeightKg: Number(row.estimated_weight_kg ?? 5),
    location: row.location,
    latitude: row.latitude,
    longitude: row.longitude,
    imageUrl: row.image_url,
    expiryDate: row.expiry_date,
    status: row.status as DonationStatus,
    providerId: row.provider_id,
    createdAt: row.created_at,
  }
}

function mapRequest(row: RequestRow): DonationRequest {
  return {
    id: row.id,
    donationId: row.donation_id,
    requesterId: row.requester_id,
    status: row.status as RequestStatus,
    pickupCode: row.pickup_code,
    createdAt: row.created_at,
    completedAt: row.completed_at ?? undefined,
  }
}

// ============================================================
// Storage Helpers (Donation Photos)
// ============================================================

export function validateImageFile(
  file: File,
  locale: "ar" | "en" = "ar"
): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return locale === "ar"
      ? "يرجى اختيار صورة بصيغة JPG أو PNG أو WebP فقط."
      : "Please select a JPG, PNG, or WebP image only."
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return locale === "ar"
      ? "حجم الصورة كبير جداً. الحد الأقصى المسموح هو 5 ميجابايت."
      : "Image is too large. Maximum allowed size is 5MB."
  }
  return null
}

export async function uploadDonationImage(
  file: File,
  userId: string
): Promise<string> {
  const validationError = validateImageFile(file, "en")
  if (validationError) throw new Error(validationError)

  const supabase = createClient()
  const extMap: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  }
  const ext = extMap[file.type] || "jpg"
  const uniqueId =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  const filePath = `${userId}/${uniqueId}.${ext}`

  const { error: uploadError } = await supabase.storage
    .from(DONATION_BUCKET)
    .upload(filePath, file, {
      cacheControl: "3600",
      contentType: file.type,
      upsert: false,
    })

  if (uploadError) throw new Error(uploadError.message)

  const { data } = supabase.storage.from(DONATION_BUCKET).getPublicUrl(filePath)
  return data.publicUrl
}

export async function deleteDonationImageByUrl(
  imageUrl?: string | null
): Promise<void> {
  if (!imageUrl) return
  try {
    const marker = `/storage/v1/object/public/${DONATION_BUCKET}/`
    const index = imageUrl.indexOf(marker)
    if (index === -1) return

    const filePath = decodeURIComponent(imageUrl.slice(index + marker.length))
    if (!filePath) return

    const supabase = createClient()
    await supabase.storage.from(DONATION_BUCKET).remove([filePath])
  } catch {
    // Non-blocking cleanup
  }
}

// ============================================================
// Automated Lifecycle RPCs
// ============================================================

export async function syncExpiredDonationsRpc(): Promise<{
  expiredDonations: number
  expiredRequests: number
}> {
  try {
    const supabase = createClient()
    const { data, error } = await supabase.rpc("sync_expired_donations")
    if (error || !data) return { expiredDonations: 0, expiredRequests: 0 }
    return {
      expiredDonations: Number(data.expired_donations ?? 0),
      expiredRequests: Number(data.expired_requests ?? 0),
    }
  } catch {
    return { expiredDonations: 0, expiredRequests: 0 }
  }
}

export async function releaseAcceptedRequestRpc(
  requestId: string
): Promise<"released" | "expired"> {
  const supabase = createClient()
  const { data, error } = await supabase.rpc("release_accepted_request", {
    p_request_id: requestId,
  })
  if (error) throw new Error(error.message)
  return data === "expired" ? "expired" : "released"
}

// ============================================================
// Directory (Safe RPC — Zero Emails Exposed)
// ============================================================

export async function fetchOrganisationDirectory(): Promise<
  Record<string, OrganisationSummary>
> {
  const supabase = createClient()
  const { data, error } = await supabase.rpc("get_organisation_directory")

  if (error) throw new Error(error.message)

  const map: Record<string, OrganisationSummary> = {}
  ;(data as DirectoryRow[] | null)?.forEach((row) => {
    map[row.id] = {
      id: row.id,
      name: row.name,
      organisation: row.organisation,
      role: row.role as Role,
      isVerified: row.is_verified,
    }
  })
  return map
}

// ============================================================
// Platform Announcement (Public Read / Admin Write)
// ============================================================

export async function fetchPlatformAnnouncement(): Promise<PlatformAnnouncement> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("platform_settings")
    .select(
      "announcement_enabled, announcement_ar, announcement_en, announcement_type, updated_at"
    )
    .eq("id", 1)
    .maybeSingle()

  if (error || !data) {
    return { enabled: false, ar: "", en: "", type: "info" }
  }

  return {
    enabled: Boolean(data.announcement_enabled),
    ar: data.announcement_ar || "",
    en: data.announcement_en || "",
    type: (data.announcement_type as AnnouncementType) || "info",
    updatedAt: data.updated_at,
  }
}

export async function updatePlatformAnnouncementAdmin(
  payload: Omit<PlatformAnnouncement, "updatedAt">
): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase.rpc("admin_update_announcement", {
    p_enabled: payload.enabled,
    p_ar: payload.ar,
    p_en: payload.en,
    p_type: payload.type,
  })
  if (error) throw new Error(error.message)

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("faza:announcement-updated"))
  }
}

// ============================================================
// Donations
// ============================================================

export async function fetchAllDonations(): Promise<Donation[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("donations")
    .select("*")
    .order("created_at", { ascending: false })

  if (error) throw new Error(error.message)
  return ((data as DonationRow[]) || []).map(mapDonation)
}

export async function fetchProviderDonations(
  providerId: string
): Promise<Donation[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("donations")
    .select("*")
    .eq("provider_id", providerId)
    .order("created_at", { ascending: false })

  if (error) throw new Error(error.message)
  return ((data as DonationRow[]) || []).map(mapDonation)
}

export interface SaveDonationPayload {
  title: string
  description: string
  category: string
  quantity: string
  estimatedWeightKg: number
  location: string
  latitude?: number | null
  longitude?: number | null
  imageUrl?: string | null
  expiryDate: string
  providerId: string
}

export async function createDonationDb(
  payload: SaveDonationPayload
): Promise<Donation> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("donations")
    .insert({
      title: payload.title,
      description: payload.description,
      category: payload.category,
      quantity: payload.quantity,
      estimated_weight_kg: payload.estimatedWeightKg,
      location: payload.location,
      latitude: payload.latitude ?? null,
      longitude: payload.longitude ?? null,
      image_url: payload.imageUrl ?? null,
      expiry_date: payload.expiryDate,
      status: DonationStatus.Active,
      provider_id: payload.providerId,
    })
    .select("*")
    .single()

  if (error || !data) throw new Error(error?.message || "Failed to create donation")
  return mapDonation(data as DonationRow)
}

export async function updateDonationDb(
  donationId: string,
  payload: Omit<SaveDonationPayload, "providerId">
): Promise<Donation> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("donations")
    .update({
      title: payload.title,
      description: payload.description,
      category: payload.category,
      quantity: payload.quantity,
      estimated_weight_kg: payload.estimatedWeightKg,
      location: payload.location,
      latitude: payload.latitude ?? null,
      longitude: payload.longitude ?? null,
      image_url: payload.imageUrl ?? null,
      expiry_date: payload.expiryDate,
      updated_at: new Date().toISOString(),
    })
    .eq("id", donationId)
    .select("*")
    .single()

  if (error || !data) throw new Error(error?.message || "Failed to update donation")
  return mapDonation(data as DonationRow)
}

export async function deleteDonationDb(
  donationId: string,
  imageUrl?: string | null
): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase.from("donations").delete().eq("id", donationId)
  if (error) throw new Error(error.message)
  if (imageUrl) {
    await deleteDonationImageByUrl(imageUrl)
  }
}

// ============================================================
// Requests & Atomic RPCs
// ============================================================

export async function fetchProviderRequests(
  providerId: string
): Promise<DonationRequest[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("donation_requests")
    .select(
      "id, donation_id, requester_id, status, pickup_code, created_at, completed_at, donations!inner(provider_id)"
    )
    .eq("donations.provider_id", providerId)
    .order("created_at", { ascending: false })

  if (error) throw new Error(error.message)
  return ((data as unknown as RequestRow[]) || []).map(mapRequest)
}

export async function fetchCharityRequests(
  charityId: string
): Promise<DonationRequest[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("donation_requests")
    .select("*")
    .eq("requester_id", charityId)
    .order("created_at", { ascending: false })

  if (error) throw new Error(error.message)
  return ((data as RequestRow[]) || []).map(mapRequest)
}

export async function createDonationRequestDb(
  donationId: string,
  requesterId: string
): Promise<DonationRequest> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("donation_requests")
    .insert({
      donation_id: donationId,
      requester_id: requesterId,
      status: RequestStatus.Pending,
    })
    .select("*")
    .single()

  if (error || !data) throw new Error(error?.message || "Failed to submit request")
  return mapRequest(data as RequestRow)
}

export async function acceptRequestRpc(requestId: string): Promise<string> {
  const supabase = createClient()
  const { data, error } = await supabase.rpc("accept_donation_request", {
    p_request_id: requestId,
  })
  if (error) throw new Error(error.message)
  return String(data ?? "")
}

export async function rejectRequestRpc(requestId: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase.rpc("reject_donation_request", {
    p_request_id: requestId,
  })
  if (error) throw new Error(error.message)
}

export async function completeRequestRpc(
  requestId: string,
  pickupCode: string
): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase.rpc("complete_donation_request", {
    p_request_id: requestId,
    p_pickup_code: pickupCode.trim().toUpperCase(),
  })
  if (error) throw new Error(error.message)
}

// ============================================================
// Admin-Only Queries & Audited RPCs
// ============================================================

export async function fetchAllRequestsAdmin(): Promise<DonationRequest[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("donation_requests")
    .select("*")
    .order("created_at", { ascending: false })

  if (error) throw new Error(error.message)
  return ((data as RequestRow[]) || []).map(mapRequest)
}

export async function fetchAllProfilesAdmin(): Promise<User[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, name, email, role, organisation, is_verified, is_suspended, created_at"
    )
    .order("created_at", { ascending: false })

  if (error) throw new Error(error.message)
  return ((data as ProfileRow[]) || []).map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role as Role,
    organisation: row.organisation,
    isVerified: row.is_verified,
    isSuspended: Boolean(row.is_suspended),
    createdAt: row.created_at,
  }))
}

export async function setUserVerificationAdmin(
  userId: string,
  isVerified: boolean
): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase.rpc("admin_set_user_verification", {
    p_user_id: userId,
    p_is_verified: isVerified,
  })
  if (error) throw new Error(error.message)
}

export async function setUserSuspensionAdmin(
  userId: string,
  isSuspended: boolean
): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase.rpc("admin_set_user_suspension", {
    p_user_id: userId,
    p_is_suspended: isSuspended,
  })
  if (error) throw new Error(error.message)
}

export async function adminDeleteDonationDb(
  donationId: string,
  imageUrl?: string | null
): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase.rpc("admin_delete_donation", {
    p_donation_id: donationId,
  })
  if (error) throw new Error(error.message)
  if (imageUrl) {
    await deleteDonationImageByUrl(imageUrl)
  }
}

export async function fetchAuditLogsAdmin(limit = 60): Promise<AuditLog[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("audit_logs")
    .select("id, actor_id, action, target_type, target_id, details, created_at")
    .order("created_at", { ascending: false })
    .limit(limit)

  if (error) throw new Error(error.message)
  return ((data as AuditLogRow[]) || []).map((row) => ({
    id: row.id,
    actorId: row.actor_id,
    action: row.action,
    targetType: row.target_type,
    targetId: row.target_id,
    details: row.details || {},
    createdAt: row.created_at,
  }))
}

// ============================================================
// Public Live Impact Stats (Safe Aggregate RPC)
// ============================================================

export interface PublicImpactStats {
  rescuedKg: number
  completedDonations: number
  activeDonations: number
  verifiedProviders: number
  verifiedCharities: number
}

export async function fetchPublicImpactStats(): Promise<PublicImpactStats> {
  try {
    const supabase = createClient()
    const { data, error } = await supabase.rpc("get_public_impact_stats")
    if (error || !data) {
      return {
        rescuedKg: 0,
        completedDonations: 0,
        activeDonations: 0,
        verifiedProviders: 0,
        verifiedCharities: 0,
      }
    }
    return {
      rescuedKg: Number(data.rescued_kg ?? 0),
      completedDonations: Number(data.completed_donations ?? 0),
      activeDonations: Number(data.active_donations ?? 0),
      verifiedProviders: Number(data.verified_providers ?? 0),
      verifiedCharities: Number(data.verified_charities ?? 0),
    }
  } catch {
    return {
      rescuedKg: 0,
      completedDonations: 0,
      activeDonations: 0,
      verifiedProviders: 0,
      verifiedCharities: 0,
    }
  }
}