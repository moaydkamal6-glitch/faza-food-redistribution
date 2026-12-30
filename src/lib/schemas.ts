import { z } from "zod"

export const FOOD_CATEGORIES = [
  "vegetables",
  "fruits",
  "baked goods",
  "dairy",
  "prepared meals",
  "mixed",
] as const

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(80, "Full name is too long"),
  email: z.string().trim().email("Please enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Za-z]/, "Password must include at least one letter")
    .regex(/[0-9]/, "Password must include at least one number"),
  role: z.enum(["provider", "charity"]),
  organisation: z
    .string()
    .trim()
    .min(2, "Organisation name must be at least 2 characters")
    .max(100, "Organisation name is too long"),
})

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
})

export const donationSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(100, "Title is too long"),
  description: z
    .string()
    .trim()
    .min(5, "Description must be at least 5 characters")
    .max(600, "Description is too long"),
  category: z.enum(FOOD_CATEGORIES),
  quantity: z
    .string()
    .trim()
    .min(1, "Quantity is required")
    .max(60, "Quantity text is too long"),
  estimatedWeightKg: z.coerce
    .number()
    .positive("Estimated weight must be greater than 0")
    .max(10000, "Weight seems unusually high"),
  location: z
    .string()
    .trim()
    .min(2, "Pickup location is required")
    .max(150, "Location is too long"),
  expiryDate: z.string().min(1, "Expiry date is required"),
})

export const pickupCodeSchema = z.object({
  pickupCode: z
    .string()
    .trim()
    .length(6, "Pickup code must be exactly 6 characters")
    .regex(/^[A-Za-z0-9]+$/, "Pickup code must contain only letters and numbers"),
})