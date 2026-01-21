import { z } from "zod"

// Auth validations
export const loginSchema = z.object({
  email: z.string().email("Please enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
})

export const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      "Password must contain uppercase, lowercase, and number"
    ),
  phone: z.string().optional(),
})

// Provider validations
export const providerSchema = z.object({
  licenseNumber: z.string().min(1, "License number is required"),
  specialtyId: z.string().min(1, "Specialty is required"),
  practiceName: z.string().optional(),
  practiceType: z.enum([
    "HOSPITAL",
    "CLINIC",
    "PRIVATE_PRACTICE",
    "DIAGNOSTIC_CENTER",
    "PHARMACY",
    "INDIVIDUAL",
    "TELEHEALTH",
  ]),
  bio: z.string().max(1000, "Bio must be 1000 characters or less").optional(),
  address: z.string().min(10, "Please enter a complete address"),
  stateId: z.string().min(1, "State is required"),
  lgaId: z.string().min(1, "LGA is required"),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  consultationFee: z.number().positive("Fee must be positive"),
})

// Review validations
export const reviewSchema = z.object({
  providerId: z.string().min(1, "Provider is required"),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(100).optional(),
  comment: z.string().max(1000).optional(),
})

// Search validations
export const searchProvidersSchema = z.object({
  query: z.string().optional(),
  specialtyId: z.string().optional(),
  stateId: z.string().optional(),
  lgaId: z.string().optional(),
  practiceType: z
    .enum([
      "HOSPITAL",
      "CLINIC",
      "PRIVATE_PRACTICE",
      "DIAGNOSTIC_CENTER",
      "PHARMACY",
      "INDIVIDUAL",
      "TELEHEALTH",
    ])
    .optional(),
  minRating: z.number().min(0).max(5).optional(),
  isVerified: z.boolean().optional(),
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(50).default(20),
})

// Listing update validations
export const listingUpdateSchema = z.object({
  providerId: z.string().min(1),
  field: z.string().min(1),
  newValue: z.string().min(1),
})

export const listingVoteSchema = z.object({
  updateId: z.string().min(1),
  vote: z.boolean(),
})

// Patient profile validations
export const patientProfileSchema = z.object({
  dateOfBirth: z.date().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"]).optional(),
  bloodType: z
    .enum([
      "A_POSITIVE",
      "A_NEGATIVE",
      "B_POSITIVE",
      "B_NEGATIVE",
      "AB_POSITIVE",
      "AB_NEGATIVE",
      "O_POSITIVE",
      "O_NEGATIVE",
    ])
    .optional(),
  allergies: z.array(z.string()).optional(),
  conditions: z.array(z.string()).optional(),
  stateId: z.string().optional(),
  lgaId: z.string().optional(),
})

// Medical record validations
export const medicalRecordSchema = z.object({
  type: z.enum([
    "LAB_RESULT",
    "PRESCRIPTION",
    "DIAGNOSIS",
    "IMAGING",
    "VACCINATION",
    "OTHER",
  ]),
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  recordDate: z.date(),
})

export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>
export type ProviderInput = z.infer<typeof providerSchema>
export type ReviewInput = z.infer<typeof reviewSchema>
export type SearchProvidersInput = z.infer<typeof searchProvidersSchema>
export type ListingUpdateInput = z.infer<typeof listingUpdateSchema>
export type ListingVoteInput = z.infer<typeof listingVoteSchema>
export type PatientProfileInput = z.infer<typeof patientProfileSchema>
export type MedicalRecordInput = z.infer<typeof medicalRecordSchema>
