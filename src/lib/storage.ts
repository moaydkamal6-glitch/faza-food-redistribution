"use client"

import { User } from "@/types"
import { Donation, DonationStatus, DonationRequest, RequestStatus } from "@/types"

// Users
export const getUsers = (): User[] => {
  const stored = localStorage.getItem("users")
  return stored ? JSON.parse(stored) : []
}
export const getUser = (id: string): User | null => {
  const allUsers = getUsers()
  return allUsers.find((u) => u.id === id) || null
}
export const saveUser = (user: User): void => {
  const allUsers = getUsers()
  const index = allUsers.findIndex((u) => u.id === user.id)
  if (index >= 0) {
    allUsers[index] = user
  } else {
    allUsers.push(user)
  }
  localStorage.setItem("users", JSON.stringify(allUsers))
}

// Donations
export const getDonations = (): Donation[] => {
  const stored = localStorage.getItem("donations")
  return stored ? JSON.parse(stored) : []
}
export const getDonation = (id: string): Donation | null => {
  const allDonations = getDonations()
  return allDonations.find((d) => d.id === id) || null
}
export const createDonation = (donation: Donation): Donation => {
  const allDonations = getDonations()
  allDonations.push(donation)
  localStorage.setItem("donations", JSON.stringify(allDonations))
  return donation
}
export const updateDonation = (donation: Donation): Donation => {
  const allDonations = getDonations()
  const index = allDonations.findIndex((d) => d.id === donation.id)
  if (index >= 0) {
    allDonations[index] = donation
    localStorage.setItem("donations", JSON.stringify(allDonations))
  }
  return donation
}
export const deleteDonation = (id: string): void => {
  const allDonations = getDonations()
  const filtered = allDonations.filter((d) => d.id !== id)
  localStorage.setItem("donations", JSON.stringify(filtered))
}
export const getByProvider = (providerId: string): Donation[] => {
  const allDonations = getDonations()
  return allDonations.filter((d) => d.providerId === providerId)
}

export const getRequestsByProvider = (providerId: string): DonationRequest[] => {
  const allRequests = getRequests()
  return allRequests.filter((r) => {
    const donation = getDonation(r.donationId)
    return donation && donation.providerId === providerId
  })
}

// Requests
export const getRequests = (): DonationRequest[] => {
  const stored = localStorage.getItem("requests")
  return stored ? JSON.parse(stored) : []
}
export const getRequest = (id: string): DonationRequest | null => {
  const allRequests = getRequests()
  return allRequests.find((r) => r.id === id) || null
}

export const isDonationExpired = (expiryDate: Date): boolean => {
  return new Date(expiryDate) < new Date()
}
export const createRequest = (request: DonationRequest): DonationRequest => {
  const allRequests = getRequests()
  allRequests.push(request)
  localStorage.setItem("requests", JSON.stringify(allRequests))
  return request
}
export const updateRequestStatus = (id: string, status: RequestStatus): DonationRequest => {
  const allRequests = getRequests()
  const index = allRequests.findIndex((r) => r.id === id)
  if (index >= 0) {
    allRequests[index].status = status
    if (status === RequestStatus.Completed) {
      allRequests[index].completedAt = new Date()
    } else {
      allRequests[index].completedAt = undefined
    }
    localStorage.setItem("requests", JSON.stringify(allRequests))
  }
  return allRequests[index] || null
}
export const getByCharity = (charityId: string): DonationRequest[] => {
  const allRequests = getRequests()
  return allRequests.filter((r) => r.requesterId === charityId)
}