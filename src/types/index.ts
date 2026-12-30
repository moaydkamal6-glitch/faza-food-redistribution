export enum Role {
  Provider = "provider",
  Charity = "charity",
  Admin = "admin",
}

export interface User {
  id: string
  name: string
  email: string
  role: Role
  organisation?: string
  isVerified?: boolean
  isSuspended?: boolean
  createdAt?: string
}

export interface OrganisationSummary {
  id: string
  name: string
  organisation: string
  role: Role
  isVerified: boolean
}

export enum DonationStatus {
  Active = "active",
  Accepted = "accepted",
  Rejected = "rejected",
  Completed = "completed",
  Expired = "expired",
}

export interface Donation {
  id: string
  title: string
  description: string
  category: string
  quantity: string
  estimatedWeightKg?: number
  location: string
  latitude?: number | null
  longitude?: number | null
  imageUrl?: string | null
  expiryDate: Date | string
  status: DonationStatus
  providerId: string
  createdAt?: string
}

export enum RequestStatus {
  Pending = "pending",
  Accepted = "accepted",
  Rejected = "rejected",
  Completed = "completed",
  Expired = "expired",
}

export interface DonationRequest {
  id: string
  donationId: string
  requesterId: string
  status: RequestStatus
  pickupCode?: string | null
  createdAt: Date | string
  completedAt?: Date | string
}

export type AnnouncementType = "info" | "warning" | "campaign"

export interface PlatformAnnouncement {
  enabled: boolean
  ar: string
  en: string
  type: AnnouncementType
  updatedAt?: string
}

export interface AuditLog {
  id: string
  actorId: string | null
  action: string
  targetType: string
  targetId: string | null
  details: Record<string, unknown>
  createdAt: string
}