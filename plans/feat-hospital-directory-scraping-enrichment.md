# Feature: Hospital Directory with Data Scraping and Enrichment

## Enhancement Summary

**Deepened on:** 2026-01-22
**Research agents used:** architecture-strategist, security-sentinel, performance-oracle, data-integrity-guardian, code-simplicity-reviewer, kieran-typescript-reviewer, agent-native-reviewer, best-practices-researcher, framework-docs-researcher, pattern-recognition-specialist

### Key Improvements from Research

1. **Architecture Decision Reversal**: Consider extending Provider model with `isFacility` flag instead of separate Hospital model (reduces 400+ LOC, reuses existing infrastructure)
2. **Simplified Type Enum**: Reduce HospitalType from 7 to 3 types for MVP (TEACHING_HOSPITAL, FEDERAL_MEDICAL_CENTRE, GOVERNMENT_HOSPITAL)
3. **Skip API Enrichment for MVP**: Manual data entry or crowdsourcing instead of Google Places API ($0 cost, higher accuracy)
4. **Single-Page Detail View**: Replace 4-tab layout with simple single-page for sparse data (~200 LOC reduction)
5. **Security Hardening**: API key protection, rate limiting, input validation with Zod
6. **Performance Optimization**: Full-text search indexes, batched enrichment, database query optimization
7. **Data Integrity**: Transaction wrappers, State/LGA validation, rating reconciliation jobs

### Critical Security Findings

- Never expose Google API key in client-side code or stored photo URLs
- Add rate limiting infrastructure before enrichment scripts
- Validate State/LGA relationships to prevent geographic mismatches
- Add CHECK constraint for rating (1-5)

### Performance Recommendations

- Use `Prisma.ProviderWhereInput` instead of `Record<string, unknown>` for type safety
- Implement PostgreSQL full-text search with tsvector (not MySQL @@fulltext)
- Add compound indexes: `[type, stateId, isActive]`, `[isActive, averageRating]`
- Use database aggregation for rating calculations instead of fetching all reviews

---

## Overview

Import ~98 approved Nigerian nursing internship hospitals from a public list, enrich each hospital's profile via Google search, and create a dedicated hospital directory with detail views. This feature serves nursing internship candidates searching for placement hospitals.

## Problem Statement

The current platform focuses on individual healthcare providers but lacks comprehensive hospital/facility data. Nursing students and healthcare professionals need:
- A searchable directory of accredited hospitals
- Detailed hospital profiles (services, bed count, contact info, photos)
- Map-based discovery of hospitals by location

The source list contains ~98 hospitals across categories:
- 32 Teaching Hospitals
- 22 Federal Medical Centres
- 40+ General, Military & Specialist Hospitals
- 4 FCT District Hospitals

## Proposed Solution

### Architecture Decision: New Hospital Model

Create a separate `Hospital` model instead of overloading the existing `Provider` model. This provides:
- Clean separation between individual practitioners and institutional facilities
- Hospital-specific fields (bedCount, services[], accreditation) without nullables
- No awkward workarounds for required Provider fields (userId, licenseNumber, consultationFee)
- Shared infrastructure for mapping, reviews, and location relations

### High-Level Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          IMPLEMENTATION FLOW                                 │
└─────────────────────────────────────────────────────────────────────────────┘

Phase 1: Schema & Seed Data
├── Add Hospital model to Prisma schema
├── Add HospitalType enum
├── Create seed script with 98 hospitals
└── Run migration

Phase 2: Data Enrichment
├── Integrate Google Places API
├── Geocode addresses for coordinates
├── Fetch contact info, hours, photos
└── Store enriched data

Phase 3: UI Implementation
├── Create /hospitals listing page
├── Create /hospitals/[id] detail page
├── Add hospital filters and map view
└── Integrate with existing navigation
```

## Technical Approach

### Database Schema Changes

```prisma
// prisma/schema.prisma - additions

enum HospitalType {
  TEACHING_HOSPITAL
  FEDERAL_MEDICAL_CENTRE
  GENERAL_HOSPITAL
  SPECIALIST_HOSPITAL
  MILITARY_HOSPITAL
  DISTRICT_HOSPITAL
  PRIVATE_HOSPITAL
}

model Hospital {
  id              String        @id @default(cuid())
  name            String
  slug            String        @unique
  type            HospitalType
  description     String?

  // Location
  address         String
  stateId         String
  lgaId           String?
  latitude        Float?
  longitude       Float?

  // Contact
  phone           String?
  email           String?
  website         String?

  // Facility Info
  bedCount        Int?
  services        String[]      @default([])
  departments     String[]      @default([])
  operatingHours  Json?         // {"emergency": "24/7", "outpatient": "Mon-Fri 8am-4pm"}
  amenities       String[]      @default([])

  // Media
  photos          String[]      @default([])
  logoUrl         String?

  // Accreditation
  accreditedFor   String[]      @default([]) // ["nursing_internship", "medical_residency"]
  accreditationBody String?     // "NMCN", "MDCN", etc.

  // Metadata
  isVerified      Boolean       @default(false)
  isActive        Boolean       @default(true)
  averageRating   Float         @default(0)
  totalReviews    Int           @default(0)
  isTestData      Boolean       @default(false)
  dataSource      String?       // "fellownurses_scrape", "manual", etc.
  lastEnriched    DateTime?

  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt
  deletedAt       DateTime?

  // Relations
  state           NigerianState @relation(fields: [stateId], references: [id])
  lga             LGA?          @relation(fields: [lgaId], references: [id])
  reviews         HospitalReview[]

  @@index([stateId])
  @@index([type])
  @@index([isVerified, isActive])
  @@index([averageRating])
  @@fulltext([name, description])
}

model HospitalReview {
  id          String    @id @default(cuid())
  hospitalId  String
  userId      String
  rating      Int       // 1-5
  title       String?
  content     String
  visitDate   DateTime?

  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  deletedAt   DateTime?

  hospital    Hospital  @relation(fields: [hospitalId], references: [id], onDelete: Cascade)
  user        User      @relation(fields: [userId], references: [id])

  @@unique([hospitalId, userId])
  @@index([hospitalId])
  @@index([rating])
}

// Update NigerianState and LGA models to include Hospital relation
model NigerianState {
  // ... existing fields ...
  hospitals   Hospital[]
}

model LGA {
  // ... existing fields ...
  hospitals   Hospital[]
}

// Update User model
model User {
  // ... existing fields ...
  hospitalReviews HospitalReview[]
}
```

### Implementation Phases

#### Phase 1: Schema & Seed Data

**Files to create/modify:**
- `prisma/schema.prisma` - Add Hospital model and relations
- `prisma/seed-hospitals.ts` - Hospital seeding script
- `lib/hospital-data.ts` - Static hospital data from scraped source

```typescript
// lib/hospital-data.ts
export const NURSING_INTERNSHIP_HOSPITALS = [
  // Teaching Hospitals
  { name: "Lagos University Teaching Hospital", location: "Idi-Araba, Lagos", type: "TEACHING_HOSPITAL", stateCode: "LA" },
  { name: "University College Hospital", location: "Ibadan", type: "TEACHING_HOSPITAL", stateCode: "OY" },
  { name: "Ahmadu Bello University Teaching Hospital", location: "Zaria", type: "TEACHING_HOSPITAL", stateCode: "KD" },
  // ... 29 more teaching hospitals

  // Federal Medical Centres
  { name: "Federal Medical Centre Abeokuta", location: "Abeokuta", type: "FEDERAL_MEDICAL_CENTRE", stateCode: "OG" },
  { name: "Federal Medical Centre Abuja", location: "Abuja", type: "FEDERAL_MEDICAL_CENTRE", stateCode: "FC" },
  // ... 20 more FMCs

  // General & Specialist Hospitals
  { name: "National Hospital Abuja", location: "Abuja", type: "GENERAL_HOSPITAL", stateCode: "FC" },
  { name: "St. Nicholas Hospital", location: "Lagos", type: "SPECIALIST_HOSPITAL", stateCode: "LA" },
  // ... 38 more

  // FCT District Hospitals
  { name: "Asokoro District Hospital", location: "Abuja", type: "DISTRICT_HOSPITAL", stateCode: "FC" },
  // ... 3 more
] as const
```

```typescript
// prisma/seed-hospitals.ts
import { PrismaClient, HospitalType } from '@prisma/client'
import { NURSING_INTERNSHIP_HOSPITALS } from '../lib/hospital-data'

const prisma = new PrismaClient()

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

async function seedHospitals() {
  console.log('🏥 Seeding hospitals...')

  let created = 0
  let skipped = 0

  for (const hospital of NURSING_INTERNSHIP_HOSPITALS) {
    // Find state by code
    const state = await prisma.nigerianState.findUnique({
      where: { code: hospital.stateCode },
      include: { lgas: true }
    })

    if (!state) {
      console.warn(`⚠️ State not found: ${hospital.stateCode} for ${hospital.name}`)
      skipped++
      continue
    }

    // Try to match LGA from location string
    const lga = state.lgas.find(l =>
      hospital.location.toLowerCase().includes(l.name.toLowerCase())
    )

    const slug = slugify(hospital.name)

    await prisma.hospital.upsert({
      where: { slug },
      update: {},
      create: {
        name: hospital.name,
        slug,
        type: hospital.type as HospitalType,
        address: hospital.location,
        stateId: state.id,
        lgaId: lga?.id,
        accreditedFor: ['nursing_internship'],
        accreditationBody: 'NMCN',
        isTestData: true,
        dataSource: 'fellownurses_scrape',
      }
    })

    created++
    process.stdout.write(`\r✅ Created ${created} hospitals...`)
  }

  console.log(`\n✅ Seeded ${created} hospitals (${skipped} skipped)`)
}

seedHospitals()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
```

#### Phase 2: Data Enrichment

**Files to create:**
- `lib/enrichment/google-places.ts` - Google Places API client
- `lib/enrichment/geocoding.ts` - Address geocoding
- `scripts/enrich-hospitals.ts` - Enrichment runner

```typescript
// lib/enrichment/google-places.ts
const GOOGLE_PLACES_API_KEY = process.env.GOOGLE_PLACES_API_KEY

interface PlaceDetails {
  phone?: string
  website?: string
  hours?: Record<string, string>
  photos?: string[]
  rating?: number
  coordinates?: { lat: number; lng: number }
}

export async function enrichHospitalFromGoogle(
  name: string,
  location: string
): Promise<PlaceDetails | null> {
  try {
    // Step 1: Find Place ID
    const searchQuery = `${name} ${location} Nigeria hospital`
    const findPlaceUrl = `https://maps.googleapis.com/maps/api/place/findplacefromtext/json?input=${encodeURIComponent(searchQuery)}&inputtype=textquery&fields=place_id&key=${GOOGLE_PLACES_API_KEY}`

    const findResponse = await fetch(findPlaceUrl)
    const findData = await findResponse.json()

    if (!findData.candidates?.length) {
      return null
    }

    const placeId = findData.candidates[0].place_id

    // Step 2: Get Place Details
    const detailsUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=formatted_phone_number,website,opening_hours,photos,rating,geometry&key=${GOOGLE_PLACES_API_KEY}`

    const detailsResponse = await fetch(detailsUrl)
    const detailsData = await detailsResponse.json()

    if (!detailsData.result) {
      return null
    }

    const result = detailsData.result

    return {
      phone: result.formatted_phone_number,
      website: result.website,
      hours: parseOpeningHours(result.opening_hours),
      photos: result.photos?.slice(0, 5).map((p: any) =>
        `https://maps.googleapis.com/maps/api/place/photo?maxwidth=800&photo_reference=${p.photo_reference}&key=${GOOGLE_PLACES_API_KEY}`
      ),
      rating: result.rating,
      coordinates: result.geometry?.location ? {
        lat: result.geometry.location.lat,
        lng: result.geometry.location.lng
      } : undefined
    }
  } catch (error) {
    console.error(`Failed to enrich ${name}:`, error)
    return null
  }
}

function parseOpeningHours(hours: any): Record<string, string> | undefined {
  if (!hours?.weekday_text) return undefined

  const parsed: Record<string, string> = {}
  for (const line of hours.weekday_text) {
    const [day, time] = line.split(': ')
    parsed[day.toLowerCase()] = time
  }
  return parsed
}
```

```typescript
// scripts/enrich-hospitals.ts
import { PrismaClient } from '@prisma/client'
import { enrichHospitalFromGoogle } from '../lib/enrichment/google-places'

const prisma = new PrismaClient()

async function enrichAllHospitals() {
  const hospitals = await prisma.hospital.findMany({
    where: {
      lastEnriched: null,
      deletedAt: null
    },
    include: { state: true }
  })

  console.log(`🔍 Enriching ${hospitals.length} hospitals...`)

  let enriched = 0
  let failed = 0

  for (const hospital of hospitals) {
    // Rate limiting: 1 request per second
    await new Promise(resolve => setTimeout(resolve, 1000))

    const location = `${hospital.address}, ${hospital.state.name}, Nigeria`
    const data = await enrichHospitalFromGoogle(hospital.name, location)

    if (data) {
      await prisma.hospital.update({
        where: { id: hospital.id },
        data: {
          phone: data.phone || hospital.phone,
          website: data.website || hospital.website,
          operatingHours: data.hours || hospital.operatingHours,
          photos: data.photos || hospital.photos,
          latitude: data.coordinates?.lat || hospital.latitude,
          longitude: data.coordinates?.lng || hospital.longitude,
          lastEnriched: new Date()
        }
      })
      enriched++
    } else {
      failed++
    }

    process.stdout.write(`\r📊 Progress: ${enriched} enriched, ${failed} failed`)
  }

  console.log(`\n✅ Enrichment complete: ${enriched} enriched, ${failed} failed`)
}

enrichAllHospitals()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
```

#### Phase 3: UI Implementation

**Files to create:**
- `app/hospitals/page.tsx` - Hospital listing page
- `app/hospitals/[id]/page.tsx` - Hospital detail page
- `app/hospitals/loading.tsx` - Loading skeleton
- `app/hospitals/error.tsx` - Error boundary
- `components/hospitals/HospitalCard.tsx` - Hospital card component
- `components/hospitals/HospitalFilters.tsx` - Filter sidebar
- `components/hospitals/HospitalMap.tsx` - Map with hospital markers
- `components/hospitals/HospitalViewToggle.tsx` - List/Map toggle
- `app/api/hospitals/route.ts` - Hospitals API endpoint
- `app/api/hospitals/[id]/route.ts` - Single hospital API

```tsx
// app/hospitals/page.tsx
import { Suspense } from 'react'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { HospitalFilters } from '@/components/hospitals/HospitalFilters'
import { HospitalGrid } from '@/components/hospitals/HospitalGrid'
import { HospitalGridSkeleton } from '@/components/hospitals/HospitalGridSkeleton'
import { prisma } from '@/lib/db'

interface HospitalsPageProps {
  searchParams: Promise<{
    q?: string
    type?: string
    state?: string
    page?: string
  }>
}

async function getFilterData() {
  const [types, states] = await Promise.all([
    prisma.hospital.groupBy({
      by: ['type'],
      _count: true
    }),
    prisma.nigerianState.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, code: true }
    })
  ])
  return { types, states }
}

export default async function HospitalsPage({ searchParams }: HospitalsPageProps) {
  const params = await searchParams
  const { types, states } = await getFilterData()

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 py-8">
        <div className="container max-w-7xl mx-auto px-4">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Find Hospitals</h1>
            <p className="text-muted-foreground">
              Browse {await prisma.hospital.count({ where: { isActive: true } })} accredited hospitals across Nigeria
            </p>
          </div>

          <div className="flex flex-col lg:flex-row gap-8">
            <aside className="lg:w-64 shrink-0">
              <HospitalFilters
                types={types}
                states={states}
                currentFilters={{
                  q: params.q,
                  type: params.type,
                  state: params.state
                }}
              />
            </aside>

            <div className="flex-1">
              <Suspense fallback={<HospitalGridSkeleton />}>
                <HospitalGrid searchParams={params} />
              </Suspense>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
```

```tsx
// app/hospitals/[id]/page.tsx
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { prisma } from '@/lib/db'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { MapPin, Phone, Globe, Clock, Building2, Star } from 'lucide-react'
import { HospitalMap } from '@/components/hospitals/HospitalMap'
import { HospitalReviews } from '@/components/hospitals/HospitalReviews'

const getHospital = cache(async (id: string) => {
  return prisma.hospital.findUnique({
    where: { id, deletedAt: null },
    include: {
      state: { select: { name: true, code: true } },
      lga: { select: { name: true } }
    }
  })
})

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const hospital = await getHospital(id)

  if (!hospital) {
    return { title: 'Hospital Not Found' }
  }

  return {
    title: `${hospital.name} | Mexkoy Health`,
    description: hospital.description || `${hospital.type.replace(/_/g, ' ')} in ${hospital.state.name}, Nigeria`
  }
}

export default async function HospitalDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const hospital = await getHospital(id)

  if (!hospital) {
    notFound()
  }

  const location = [hospital.address, hospital.lga?.name, hospital.state.name]
    .filter(Boolean)
    .join(', ')

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 py-8">
        <div className="container max-w-6xl mx-auto px-4">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant="secondary">
                    {hospital.type.replace(/_/g, ' ')}
                  </Badge>
                  {hospital.isVerified && (
                    <Badge variant="default">Verified</Badge>
                  )}
                </div>
                <h1 className="text-3xl font-bold mb-2">{hospital.name}</h1>
                <p className="text-muted-foreground flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  {location}
                </p>
              </div>

              {hospital.averageRating > 0 && (
                <div className="text-right">
                  <div className="flex items-center gap-1 text-2xl font-bold">
                    <Star className="h-6 w-6 fill-yellow-400 text-yellow-400" />
                    {hospital.averageRating.toFixed(1)}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {hospital.totalReviews} reviews
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Tabs */}
          <Tabs defaultValue="about">
            <TabsList>
              <TabsTrigger value="about">About</TabsTrigger>
              <TabsTrigger value="services">Services</TabsTrigger>
              <TabsTrigger value="contact">Contact</TabsTrigger>
              <TabsTrigger value="reviews">Reviews ({hospital.totalReviews})</TabsTrigger>
            </TabsList>

            <TabsContent value="about" className="mt-6">
              <div className="grid md:grid-cols-3 gap-6">
                <div className="md:col-span-2 space-y-6">
                  {hospital.description && (
                    <Card>
                      <CardHeader>
                        <CardTitle>About</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p>{hospital.description}</p>
                      </CardContent>
                    </Card>
                  )}

                  {hospital.photos.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle>Photos</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          {hospital.photos.map((photo, i) => (
                            <img
                              key={i}
                              src={photo}
                              alt={`${hospital.name} photo ${i + 1}`}
                              className="rounded-lg object-cover aspect-video"
                            />
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>

                <div className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Quick Info</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                        <span>{hospital.type.replace(/_/g, ' ')}</span>
                      </div>
                      {hospital.bedCount && (
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground">Beds:</span>
                          <span>{hospital.bedCount}</span>
                        </div>
                      )}
                      {hospital.accreditedFor.length > 0 && (
                        <div>
                          <span className="text-muted-foreground text-sm">Accredited for:</span>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {hospital.accreditedFor.map(acc => (
                              <Badge key={acc} variant="outline" className="text-xs">
                                {acc.replace(/_/g, ' ')}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="services" className="mt-6">
              <Card>
                <CardHeader>
                  <CardTitle>Services & Departments</CardTitle>
                </CardHeader>
                <CardContent>
                  {hospital.services.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {hospital.services.map(service => (
                        <Badge key={service} variant="secondary">
                          {service}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground">Service information not available</p>
                  )}

                  {hospital.departments.length > 0 && (
                    <>
                      <h4 className="font-semibold mt-6 mb-2">Departments</h4>
                      <div className="flex flex-wrap gap-2">
                        {hospital.departments.map(dept => (
                          <Badge key={dept} variant="outline">
                            {dept}
                          </Badge>
                        ))}
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="contact" className="mt-6">
              <div className="grid md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Contact Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center gap-3">
                      <MapPin className="h-5 w-5 text-muted-foreground" />
                      <span>{location}</span>
                    </div>
                    {hospital.phone && (
                      <div className="flex items-center gap-3">
                        <Phone className="h-5 w-5 text-muted-foreground" />
                        <a href={`tel:${hospital.phone}`} className="text-primary hover:underline">
                          {hospital.phone}
                        </a>
                      </div>
                    )}
                    {hospital.website && (
                      <div className="flex items-center gap-3">
                        <Globe className="h-5 w-5 text-muted-foreground" />
                        <a href={hospital.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                          {hospital.website}
                        </a>
                      </div>
                    )}
                    {hospital.operatingHours && (
                      <div className="flex items-start gap-3">
                        <Clock className="h-5 w-5 text-muted-foreground mt-0.5" />
                        <div className="text-sm">
                          {Object.entries(hospital.operatingHours as Record<string, string>).map(([day, hours]) => (
                            <div key={day} className="flex justify-between gap-4">
                              <span className="capitalize">{day}:</span>
                              <span>{hours}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {hospital.latitude && hospital.longitude && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Location</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="h-[300px] rounded-lg overflow-hidden">
                        <HospitalMap
                          hospitals={[{
                            id: hospital.id,
                            name: hospital.name,
                            latitude: hospital.latitude,
                            longitude: hospital.longitude,
                            type: hospital.type
                          }]}
                          center={[hospital.latitude, hospital.longitude]}
                          zoom={15}
                        />
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>

            <TabsContent value="reviews" className="mt-6">
              <HospitalReviews hospitalId={hospital.id} />
            </TabsContent>
          </Tabs>
        </div>
      </main>

      <Footer />
    </div>
  )
}
```

```tsx
// components/hospitals/HospitalCard.tsx
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { MapPin, Star, Building2 } from 'lucide-react'

interface HospitalCardProps {
  hospital: {
    id: string
    name: string
    type: string
    address: string
    averageRating: number
    totalReviews: number
    isVerified: boolean
    photos: string[]
    state: { name: string }
    lga: { name: string } | null
  }
}

export function HospitalCard({ hospital }: HospitalCardProps) {
  const location = [hospital.lga?.name, hospital.state.name]
    .filter(Boolean)
    .join(', ')

  return (
    <Link href={`/hospitals/${hospital.id}`}>
      <Card className="h-full hover:shadow-md transition-shadow cursor-pointer overflow-hidden">
        {hospital.photos[0] && (
          <div className="aspect-video relative">
            <img
              src={hospital.photos[0]}
              alt={hospital.name}
              className="object-cover w-full h-full"
            />
          </div>
        )}

        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-2 mb-2">
            <Badge variant="secondary" className="text-xs">
              {hospital.type.replace(/_/g, ' ')}
            </Badge>
            {hospital.isVerified && (
              <Badge variant="default" className="text-xs">Verified</Badge>
            )}
          </div>

          <h3 className="font-semibold line-clamp-2 mb-1">{hospital.name}</h3>

          <p className="text-sm text-muted-foreground flex items-center gap-1 mb-2">
            <MapPin className="h-3 w-3" />
            {location}
          </p>

          {hospital.averageRating > 0 && (
            <div className="flex items-center gap-1 text-sm">
              <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
              <span className="font-medium">{hospital.averageRating.toFixed(1)}</span>
              <span className="text-muted-foreground">({hospital.totalReviews})</span>
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  )
}
```

### API Endpoints

```typescript
// app/api/hospitals/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { z } from 'zod'

const searchSchema = z.object({
  q: z.string().optional(),
  type: z.string().optional(),
  state: z.string().optional(),
  page: z.coerce.number().default(1),
  limit: z.coerce.number().default(12)
})

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams

  const params = searchSchema.parse({
    q: searchParams.get('q'),
    type: searchParams.get('type'),
    state: searchParams.get('state'),
    page: searchParams.get('page'),
    limit: searchParams.get('limit')
  })

  const where: Record<string, unknown> = {
    isActive: true,
    deletedAt: null
  }

  if (params.q) {
    where.OR = [
      { name: { contains: params.q, mode: 'insensitive' } },
      { address: { contains: params.q, mode: 'insensitive' } }
    ]
  }

  if (params.type && params.type !== 'all') {
    where.type = params.type
  }

  if (params.state && params.state !== 'all') {
    where.stateId = params.state
  }

  const [hospitals, total] = await Promise.all([
    prisma.hospital.findMany({
      where,
      include: {
        state: { select: { name: true, code: true } },
        lga: { select: { name: true } }
      },
      orderBy: [
        { isVerified: 'desc' },
        { averageRating: 'desc' }
      ],
      skip: (params.page - 1) * params.limit,
      take: params.limit
    }),
    prisma.hospital.count({ where })
  ])

  return NextResponse.json({
    hospitals,
    pagination: {
      page: params.page,
      limit: params.limit,
      total,
      totalPages: Math.ceil(total / params.limit)
    }
  })
}
```

## Acceptance Criteria

### Functional Requirements

- [ ] **Data Import**: Successfully import all 98 hospitals from the source list
- [ ] **State/LGA Matching**: Match at least 90% of hospitals to correct State records
- [ ] **Data Enrichment**: Enrich hospital profiles with contact info from Google Places API
- [ ] **Geocoding**: Obtain coordinates for at least 80% of hospitals
- [ ] **Hospital Listing**: `/hospitals` page displays hospitals with filters (type, state)
- [ ] **Hospital Detail**: `/hospitals/[id]` shows full hospital profile with tabs
- [ ] **Map View**: Toggle between list and map view on hospital listing page
- [ ] **Search**: Search hospitals by name or location
- [ ] **Reviews**: Users can submit reviews for hospitals (authenticated only)

### Non-Functional Requirements

- [ ] **Performance**: Hospital listing page loads in <2s
- [ ] **SEO**: Hospital detail pages have proper meta tags
- [ ] **Mobile**: Responsive design for all hospital pages
- [ ] **Accessibility**: Hospital cards and detail pages meet WCAG 2.1 AA

### Quality Gates

- [ ] All TypeScript types properly defined
- [ ] Zod validation on all API inputs
- [ ] Error boundaries on all pages
- [ ] Loading skeletons implemented
- [ ] Build passes with no errors

## Success Metrics

- 98 hospitals imported successfully
- >80% of hospitals have enriched contact data
- >80% of hospitals have map coordinates
- Hospital detail pages rank in search for "[hospital name] Nigeria"

## Dependencies & Prerequisites

- Google Places API key with sufficient quota (~500 requests)
- Prisma schema migration capability
- Existing `NigerianState` and `LGA` records in database

## Risk Analysis & Mitigation

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Google API rate limiting | Medium | High | Implement exponential backoff, spread enrichment over time |
| State/LGA name mismatches | High | Medium | Create manual mapping table, fuzzy matching |
| Missing hospital coordinates | Medium | Medium | Fallback to state centroid, mark for manual review |
| Google API costs exceed budget | Low | Medium | Set spending cap, prioritize high-traffic hospitals |

## ERD Diagram

```mermaid
erDiagram
    Hospital ||--o{ HospitalReview : has
    Hospital }o--|| NigerianState : located_in
    Hospital }o--o| LGA : located_in
    User ||--o{ HospitalReview : writes

    Hospital {
        string id PK
        string name
        string slug UK
        enum type
        string address
        string stateId FK
        string lgaId FK
        float latitude
        float longitude
        string phone
        string email
        string website
        int bedCount
        json operatingHours
        string[] services
        string[] departments
        string[] photos
        string[] accreditedFor
        float averageRating
        int totalReviews
        boolean isVerified
        boolean isTestData
        datetime lastEnriched
    }

    HospitalReview {
        string id PK
        string hospitalId FK
        string userId FK
        int rating
        string title
        string content
        datetime visitDate
    }
```

## References

### Internal References
- Existing Provider model: `prisma/schema.prisma:88-121`
- Provider detail page pattern: `app/providers/[id]/page.tsx`
- Map component: `components/providers/ProviderMap.tsx`
- Nigeria locations data: `lib/nigeria-locations.ts`

### External References
- Source hospital list: https://www.fellownurses.com/2025/03/approved-hospitals-for-nursing-internship-in-nigeria-2025-updated-list.html
- Google Places API: https://developers.google.com/maps/documentation/places/web-service
- Nigeria Health Facility Registry: https://hfr.health.gov.ng/
- NMCN (Nursing & Midwifery Council): https://nmcn.gov.ng/

### Research Findings
- Best practices for healthcare data: See research agent output
- Nigerian healthcare facility standards: HFR unique identifier format
- Schema.org Hospital markup for SEO

---

## Research Insights (from /deepen-plan)

### Architecture Review Findings

**Recommendation: Consider Extending Provider Model Instead**

The architecture review suggests the Provider model can be extended rather than creating a separate Hospital model:

```prisma
model Provider {
  // Make these optional for facilities
  userId          String?   @unique  // null for facilities
  licenseNumber   String?   @unique  // null for facilities
  consultationFee Decimal?  @db.Decimal(10, 2)  // null for facilities

  // Add facility-specific fields
  isFacility      Boolean   @default(false)
  facilityType    FacilityType?
  bedCount        Int?
  services        String[]  @default([])
  phone           String?
  website         String?
}
```

**Benefits:**
- Reuses existing Review model (no HospitalReview needed)
- Reuses ProviderCard, ProviderGrid, ProviderSearchFilters
- Single query for "find any healthcare near me"
- ~400 LOC reduction

**Trade-off:** If Hospital data diverges significantly from Provider, a separate model may still be warranted.

### Security Audit Findings

**Critical Issues:**
1. **API Key Protection**: Proxy Google Places photos through server, never store API keys in database URLs
2. **Input Validation**: Add comprehensive Zod schemas for all hospital inputs
3. **Rate Limiting**: Implement before enrichment scripts (use Redis/Upstash)

**Recommended Security Schema:**
```typescript
export const hospitalSearchSchema = z.object({
  q: z.string()
    .max(100, "Search query too long")
    .transform(v => v.replace(/[^\w\s\-\.]/g, ""))
    .optional(),
  type: z.enum(["TEACHING_HOSPITAL", "FEDERAL_MEDICAL_CENTRE", "GOVERNMENT_HOSPITAL"]).optional(),
  state: z.string().max(50).regex(/^[a-zA-Z0-9\-]+$/).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});
```

### Performance Optimization Findings

**Critical Optimizations:**
1. **Full-Text Search**: Use PostgreSQL tsvector instead of LIKE queries
2. **Batch Enrichment**: Use `p-limit` for 5 concurrent requests instead of sequential
3. **Database Aggregation**: Use `prisma.aggregate()` instead of fetching all reviews

**Recommended Index Additions:**
```prisma
@@index([type, stateId, isActive])  // Most common filter combination
@@index([isActive, averageRating])   // For sorted queries
@@index([hospitalId, rating])        // On HospitalReview for efficient aggregation
```

### Data Integrity Findings

**Critical Safeguards:**
1. **State/LGA Validation**: Add database trigger or application validation
2. **Rating Constraint**: Add CHECK constraint (1-5)
3. **Transaction Wrapper**: Wrap seed script in `$transaction`
4. **Soft Delete Middleware**: Use Prisma middleware for automatic `deletedAt` filtering

**Recommended Rating Update Pattern:**
```typescript
// Use database aggregation instead of fetching all reviews
const stats = await tx.hospitalReview.aggregate({
  where: { hospitalId, deletedAt: null },
  _avg: { rating: true },
  _count: { rating: true }
});

await tx.hospital.update({
  where: { id: hospitalId },
  data: {
    averageRating: stats._avg.rating ?? 0,
    totalReviews: stats._count.rating
  }
});
```

### Simplicity Review Findings

**MVP Simplifications:**
1. Reduce HospitalType to 3 values (TEACHING_HOSPITAL, FEDERAL_MEDICAL_CENTRE, GOVERNMENT_HOSPITAL)
2. Remove non-essential fields: amenities, logoUrl, accreditationBody, departments[], operatingHours, bedCount
3. Use single-page detail view instead of 4-tab layout
4. Skip Google Places API - use manual data entry or crowdsourcing

**Estimated LOC Reduction:** ~750 lines (60%+ reduction)

### TypeScript Review Findings

**Type Safety Improvements:**
1. Use `Prisma.ProviderWhereInput` instead of `Record<string, unknown>`
2. Use `z.nativeEnum(PracticeType)` to sync Zod with Prisma enums
3. Extract shared types to `/types/entities.ts`
4. Create reusable Prisma include types with `Prisma.validator`

### Agent-Native Review Findings

**Critical Gap:** AI Doctor has 0 tools - cannot search hospitals or recommend providers.

**Recommended Tools:**
```typescript
const tools = [
  { name: "searchHospitals", description: "Search hospitals by location, type, specialty" },
  { name: "getHospitalDetails", description: "Get detailed hospital information" },
  { name: "recommendHospital", description: "Recommend hospitals based on patient needs" },
]
```

### Best Practices Research Findings

**Data Standards:**
- Use HL7 FHIR Location resource structure for interoperability
- Implement Schema.org Hospital markup for SEO
- Use Nigeria HFR (Health Facility Registry) IDs where available

**Nigerian Data Sources:**
- Nigeria Health Facility Registry: https://hfr.health.gov.ng/ (38,815+ facilities)
- Humanitarian Data Exchange: https://data.humdata.org/dataset/hotosm_nga_health_facilities
- Healthsites.io API (free, good African coverage)

**SEO Implementation:**
```typescript
// JSON-LD for hospital pages
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Hospital",
  "name": hospital.name,
  "address": { "@type": "PostalAddress", "addressRegion": hospital.state.name, "addressCountry": "NG" },
  "geo": { "@type": "GeoCoordinates", "latitude": hospital.latitude, "longitude": hospital.longitude },
  "aggregateRating": { "@type": "AggregateRating", "ratingValue": hospital.averageRating, "reviewCount": hospital.totalReviews }
}
```

### Pattern Recognition Findings

**Patterns to Follow:**
- Denormalized aggregates (averageRating, totalReviews) - existing pattern
- React cache for request deduplication - existing pattern
- Transaction for aggregate updates - existing pattern
- Suspense boundaries for streaming - existing pattern

**Patterns to Avoid:**
- Duplicated formatters (extract to /lib/formatters.ts)
- Inline type definitions (create /types/entities.ts)
- Mixed concerns in server components (extract filter building)
