import { Role, Donation, DonationStatus, DonationRequest, RequestStatus, User } from "@/types"

// Check if a donation is expired (expiryDate < now)
export function isDonationExpired(expiryDate: Date | string): boolean {
  return new Date(expiryDate) < new Date()
}

// Validate donation form fields
export function validateDonationForm(
  title: string,
  description: string,
  category: string,
  quantity: string,
  location: string,
  expiryDate: Date
): { isValid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {}

  if (!title.trim()) {
    errors.title = "Title is required"
  }

  if (!description.trim()) {
    errors.description = "Description is required"
  }

  if (!category) {
    errors.category = "Category is required"
  }

  if (!quantity.trim()) {
    errors.quantity = "Quantity is required"
  } else if (parseInt(quantity, 10) <= 0) {
    errors.quantity = "Quantity must be greater than 0"
  }

  if (!location.trim()) {
    errors.location = "Location is required"
  }

  if (isDonationExpired(expiryDate)) {
    errors.expiryDate = "Expired donations cannot be added"
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

// Check if a user can edit a donation
export function canEditDonation(
  user: User | null,
  donation: Donation
): boolean {
  if (!user) return false
  // Provider or admin can edit their own donation
  if (user.role === Role.Provider || user.role === Role.Admin) {
    return user.id === donation.providerId
  }
  return false
}

// Check if a user can request a donation
export function canRequestDonation(
  user: User | null,
  donation: Donation
): boolean {
  if (!user) return false
  // Charities can request, providers and admins cannot
  if (user.role === Role.Charity) {
    // Donation must not be expired and must be active
    if (isDonationExpired(donation.expiryDate)) return false
    return donation.status === DonationStatus.Active
  }
  // Providers can't request their own donations; admins can't request either
  return false
}

// Check if a user can accept a request
export function canAcceptRequest(
  user: User | null,
  donation: Donation
): boolean {
  if (!user) return false
  // Only the provider or admin can accept/reject
  if (user.role === Role.Provider || user.role === Role.Admin) {
    return user.id === donation.providerId
  }
  return false
}

// Check if a user can complete a request
export function canCompleteRequest(
  user: User | null,
  donation: Donation,
  request: DonationRequest
): boolean {
  if (!user) return false
  // Only the provider or admin can complete
  if (user.role === Role.Provider || user.role === Role.Admin) {
    return user.id === donation.providerId
  }
  return false
}

// Check if a user can reject a request
export function canRejectRequest(
  user: User | null,
  donation: Donation
): boolean {
  if (!user) return false
  // Only the provider or admin can reject
  if (user.role === Role.Provider || user.role === Role.Admin) {
    return user.id === donation.providerId
  }
  return false
}