# Nigerian Healthcare Provider Directory Platform

## Enhancement Summary

**Deepened on:** January 2026
**Research agents used:** 12 (Frontend Design, Agent-Native Architecture, TypeScript Review, Security Audit, Architecture Review, Performance Review, Data Integrity Review, Code Simplicity Review, Pattern Recognition, Agent-Native Review, Next.js 15 Best Practices, Vercel AI SDK Patterns)

### Key Improvements
1. **Simplified MVP Scope** - Focus on Provider Directory + Reviews first, defer AI Doctor and PHR to Phase 2+
2. **Agent-Native Architecture** - AI Doctor needs proper tool definitions for parity with UI
3. **Security & Compliance** - NDPA compliance requirements, encryption strategy, audit logging
4. **Performance** - Database indexes, caching strategy, mobile-first optimization for 3G

### Critical Findings
- AI Doctor has 0/10 UI capabilities as tools (major gap)
- Json field for messages is anti-pattern (needs proper relation)
- Missing audit trails for NDPA compliance
- Need Nigerian location as typed tables, not strings

---

## Overview

Build a ZocDoc-style healthcare platform for Nigeria that enables patients to find healthcare providers, read reviews, and get AI-powered medical triage assistance. The platform will feature crowdsourced listing updates with consensus-based verification and comprehensive patient medical history management.

**Project Name:** Mexkoy Health Directory
**Target Market:** Nigeria (36 states, 774 LGAs)
**Tech Stack:** Next.js 15, TypeScript, PostgreSQL, Prisma, Tailwind CSS, Claude AI

---

## Problem Statement

Nigeria faces significant healthcare access challenges:
- Limited visibility into healthcare provider availability and quality
- Fragmented and outdated provider information
- No centralized platform for patient reviews and ratings
- Lack of AI-assisted triage to help patients determine appropriate care levels
- No standardized way for patients to maintain their medical history digitally

---

## Proposed Solution

A comprehensive healthcare platform with:

1. **Provider Directory** - Searchable database of healthcare providers across Nigeria
2. **Review System** - Patient reviews with verification badges
3. **Crowdsourced Updates** - Community-driven listing accuracy with consensus mechanism
4. **AI Doctor** - Claude-powered triage assistant for first-line patient guidance
5. **Patient PHR** - Personal Health Records management with document upload

### Research Insights: MVP Scope Recommendation

**Code Simplicity Review Finding:**
> The current plan builds 3 products (Directory, AI Doctor, PHR). For true MVP, focus on Provider Directory + Reviews only. AI Doctor and PHR are separate products that can follow.

**Recommended MVP Scope:**
- Phase 1: Provider Directory + Reviews + Location Search
- Phase 2: AI Doctor Integration
- Phase 3: Patient Health Records
- Phase 4: Crowdsourced Updates

---

## Technical Approach

### Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Frontend                                 │
│  Next.js 15 App Router + React 19 + Tailwind CSS + shadcn/ui   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                         API Layer                                │
│           Next.js Route Handlers + Server Actions               │
└─────────────────────────────────────────────────────────────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        ▼                     ▼                     ▼
┌───────────────┐   ┌─────────────────┐   ┌─────────────────┐
│   PostgreSQL  │   │   Claude AI     │   │   UploadThing   │
│   (Prisma)    │   │   (Triage)      │   │   (Documents)   │
└───────────────┘   └─────────────────┘   └─────────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │   Inngest       │
                    │   (Background)  │
                    └─────────────────┘
```

### Architecture Research Insights

**Background Jobs (Architecture Review):**
- Add Inngest or Trigger.dev for background processing
- Use cases: consensus calculation, notification dispatch, audit log writes
- Keeps API responses fast for 3G connections

**Caching Strategy (Performance Review):**
- Redis/Upstash for session storage and provider search results
- Stale-while-revalidate for provider listings
- Edge caching for static Nigerian location data

### Database Schema (Core Models)

```prisma
// User Management
model User {
  id            String    @id @default(cuid())
  email         String    @unique
  password      String?
  name          String
  phone         String?
  role          UserRole  @default(PATIENT)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  patient       Patient?
  provider      Provider?
  reviews       Review[]
  auditLogs     AuditLog[]

  @@index([email])
  @@index([role])
}

enum UserRole {
  PATIENT
  PROVIDER
  ADMIN
}

// Nigerian Location Tables (typed, not strings)
model NigerianState {
  id        String   @id @default(cuid())
  name      String   @unique
  code      String   @unique
  lgas      LGA[]
  providers Provider[]
  patients  Patient[]
}

model LGA {
  id        String        @id @default(cuid())
  name      String
  stateId   String
  state     NigerianState @relation(fields: [stateId], references: [id])
  providers Provider[]
  patients  Patient[]

  @@unique([name, stateId])
  @@index([stateId])
}

// Healthcare Providers
model Provider {
  id              String        @id @default(cuid())
  userId          String        @unique
  user            User          @relation(fields: [userId], references: [id], onDelete: Cascade)

  licenseNumber   String        @unique
  specialty       Specialty     @relation(fields: [specialtyId], references: [id])
  specialtyId     String
  practiceName    String?
  practiceType    PracticeType
  bio             String?

  address         String
  stateId         String
  state           NigerianState @relation(fields: [stateId], references: [id])
  lgaId           String
  lga             LGA           @relation(fields: [lgaId], references: [id])
  latitude        Float?
  longitude       Float?

  consultationFee Decimal
  isVerified      Boolean       @default(false)
  isAvailable     Boolean       @default(true)
  averageRating   Float         @default(0)
  totalReviews    Int           @default(0)

  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt
  deletedAt       DateTime?     // Soft delete

  reviews         Review[]
  listingUpdates  ListingUpdate[]

  @@index([stateId, lgaId])
  @@index([specialtyId])
  @@index([isVerified, isAvailable])
  @@index([averageRating])
}

model Specialty {
  id        String     @id @default(cuid())
  name      String     @unique
  slug      String     @unique
  providers Provider[]
}

enum PracticeType {
  HOSPITAL
  CLINIC
  PRIVATE_PRACTICE
  DIAGNOSTIC_CENTER
  PHARMACY
}

// Patient Records
model Patient {
  id              String        @id @default(cuid())
  userId          String        @unique
  user            User          @relation(fields: [userId], references: [id], onDelete: Cascade)

  dateOfBirth     DateTime?
  gender          Gender?
  bloodType       BloodType?
  allergies       String[]
  conditions      String[]

  stateId         String?
  state           NigerianState? @relation(fields: [stateId], references: [id])
  lgaId           String?
  lga             LGA?          @relation(fields: [lgaId], references: [id])

  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  medicalRecords  MedicalRecord[]
  triageSessions  TriageSession[]
  consents        PatientConsent[]

  @@index([stateId, lgaId])
}

enum Gender {
  MALE
  FEMALE
  OTHER
  PREFER_NOT_TO_SAY
}

enum BloodType {
  A_POSITIVE
  A_NEGATIVE
  B_POSITIVE
  B_NEGATIVE
  AB_POSITIVE
  AB_NEGATIVE
  O_POSITIVE
  O_NEGATIVE
}

// NDPA Consent Management
model PatientConsent {
  id          String      @id @default(cuid())
  patientId   String
  patient     Patient     @relation(fields: [patientId], references: [id], onDelete: Cascade)

  consentType ConsentType
  granted     Boolean
  grantedAt   DateTime?
  revokedAt   DateTime?
  ipAddress   String?
  userAgent   String?

  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt

  @@unique([patientId, consentType])
  @@index([patientId])
}

enum ConsentType {
  DATA_PROCESSING
  MARKETING
  AI_TRIAGE
  DATA_SHARING
}

// Medical Records with versioning
model MedicalRecord {
  id          String      @id @default(cuid())
  patientId   String
  patient     Patient     @relation(fields: [patientId], references: [id], onDelete: Cascade)

  type        RecordType
  title       String
  description String?
  fileUrl     String?     // Encrypted at rest
  fileKey     String?
  checksum    String?     // For integrity verification

  recordDate  DateTime
  version     Int         @default(1)
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt
  deletedAt   DateTime?   // Soft delete

  @@index([patientId, type])
  @@index([recordDate])
}

enum RecordType {
  LAB_RESULT
  PRESCRIPTION
  DIAGNOSIS
  IMAGING
  VACCINATION
  OTHER
}

// Reviews
model Review {
  id          String   @id @default(cuid())
  userId      String
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  providerId  String
  provider    Provider @relation(fields: [providerId], references: [id], onDelete: Cascade)

  rating      Int      // 1-5
  title       String?
  comment     String?
  isVerified  Boolean  @default(false)

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  deletedAt   DateTime? // Soft delete

  @@unique([userId, providerId])
  @@index([providerId, rating])
  @@index([createdAt])
}

// Crowdsourced Listing Updates
model ListingUpdate {
  id          String       @id @default(cuid())
  providerId  String
  provider    Provider     @relation(fields: [providerId], references: [id], onDelete: Cascade)

  field       String       // e.g., "phone", "hours", "address"
  oldValue    String?
  newValue    String

  status      UpdateStatus @default(PENDING)
  votesFor    Int          @default(0)
  votesAgainst Int         @default(0)

  submittedBy String
  expiresAt   DateTime     // 48-hour voting window
  createdAt   DateTime     @default(now())
  resolvedAt  DateTime?

  votes       ListingVote[]

  @@index([providerId, status])
  @@index([expiresAt])
  @@index([status, createdAt])
}

enum UpdateStatus {
  PENDING
  APPROVED
  REJECTED
  CONTESTED
}

model ListingVote {
  id        String        @id @default(cuid())
  updateId  String
  update    ListingUpdate @relation(fields: [updateId], references: [id], onDelete: Cascade)
  userId    String
  vote      Boolean       // true = approve, false = reject
  createdAt DateTime      @default(now())

  @@unique([updateId, userId])
  @@index([updateId])
}

// AI Triage Sessions with proper message relation
model TriageSession {
  id          String          @id @default(cuid())
  patientId   String
  patient     Patient         @relation(fields: [patientId], references: [id], onDelete: Cascade)

  outcome     TriageOutcome?
  summary     String?

  createdAt   DateTime        @default(now())
  updatedAt   DateTime        @updatedAt

  messages    TriageMessage[]

  @@index([patientId])
  @@index([createdAt])
}

model TriageMessage {
  id          String        @id @default(cuid())
  sessionId   String
  session     TriageSession @relation(fields: [sessionId], references: [id], onDelete: Cascade)

  role        MessageRole
  content     String
  createdAt   DateTime      @default(now())

  @@index([sessionId, createdAt])
}

enum MessageRole {
  USER
  ASSISTANT
  SYSTEM
}

enum TriageOutcome {
  SELF_CARE
  SCHEDULE_APPOINTMENT
  URGENT_CARE
  EMERGENCY
}

// Audit Logging for NDPA Compliance
model AuditLog {
  id          String    @id @default(cuid())
  userId      String?
  user        User?     @relation(fields: [userId], references: [id])

  action      String    // e.g., "CREATE", "UPDATE", "DELETE", "VIEW"
  entityType  String    // e.g., "MedicalRecord", "Patient"
  entityId    String
  oldValue    Json?
  newValue    Json?
  ipAddress   String?
  userAgent   String?

  createdAt   DateTime  @default(now())

  @@index([userId])
  @@index([entityType, entityId])
  @@index([createdAt])
}
```

### Schema Research Insights

**Data Integrity Review Findings:**
- Added soft delete (`deletedAt`) for medical records and reviews
- Added versioning for medical records
- Added checksum for file integrity verification
- Added audit logging for NDPA compliance
- Added proper cascade delete rules

**TypeScript Review Findings:**
- Nigerian locations now typed tables (NigerianState, LGA) instead of strings
- Gender and BloodType now enums instead of strings
- TriageSession.messages now proper relation instead of Json field

**Security Review Findings:**
- Added PatientConsent model for NDPA consent management
- Added AuditLog for compliance tracking
- File URLs should be encrypted at rest
- Added IP and user agent tracking for audit

---

## Implementation Phases

### Phase 1: Foundation (MVP)

**Goal:** Core directory functionality with search and basic reviews

#### 1.1 Project Setup
- [ ] Initialize Next.js 15 project with TypeScript
- [ ] Configure Tailwind CSS + shadcn/ui components
- [ ] Set up PostgreSQL database with Prisma
- [ ] Configure environment variables
- [ ] Set up project structure
- [ ] Add security headers middleware

**Files to create:**
```
/app
  /layout.tsx
  /page.tsx
  /(auth)
    /login/page.tsx
    /register/page.tsx
  /(main)
    /providers/page.tsx
    /providers/[id]/page.tsx
/components
  /ui/* (shadcn components)
  /providers/ProviderCard.tsx
  /providers/ProviderSearch.tsx
  /layout/Header.tsx
  /layout/Footer.tsx
/lib
  /db.ts
  /auth.ts
  /utils.ts
  /validations.ts (Zod schemas)
/prisma
  /schema.prisma
  /seed.ts (Nigerian states/LGAs)
/middleware.ts (security headers)
```

#### 1.2 Authentication System
- [ ] Implement Auth.js (NextAuth v5) with credentials
- [ ] Create login/register pages
- [ ] Add session management with Redis
- [ ] Implement role-based access control
- [ ] Add rate limiting for auth endpoints

**Auth.js Research Insights:**
```typescript
// lib/auth.ts - Split configuration pattern
import NextAuth from "next-auth"
import { PrismaAdapter } from "@auth/prisma-adapter"
import Credentials from "next-auth/providers/credentials"
import { prisma } from "./db"

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        // Validate with Zod
        // Check user exists
        // Verify password with bcrypt
        // Return user or null
      }
    })
  ],
  callbacks: {
    session: ({ session, token }) => ({
      ...session,
      user: { ...session.user, id: token.sub, role: token.role }
    }),
    jwt: ({ token, user }) => {
      if (user) token.role = user.role
      return token
    }
  },
  pages: {
    signIn: '/login',
    error: '/login',
  }
})
```

#### 1.3 Provider Directory
- [ ] Create provider listing page with filters
- [ ] Implement search by name, specialty, location
- [ ] Build provider detail page
- [ ] Add Nigerian location selector (State/LGA)
- [ ] Implement pagination with cursor-based approach

**Performance Research Insights:**
- Use Server Components for provider listing (RSC)
- Implement `loading.tsx` for instant loading states
- Add database indexes on search fields
- Consider Meilisearch for fuzzy search (future)

#### 1.4 Review System
- [ ] Create review submission form
- [ ] Display reviews on provider profiles
- [ ] Calculate and display average ratings
- [ ] Basic moderation (profanity filter)

### Phase 2: AI Doctor Integration

**Goal:** Claude-powered medical triage assistant

#### 2.1 AI Chat Interface
- [ ] Create chat UI component with streaming
- [ ] Implement Vercel AI SDK with Claude
- [ ] Design triage conversation flow
- [ ] Add medical disclaimers
- [ ] Implement tool definitions for agent parity

**AI Doctor System Prompt with Tools (Agent-Native Architecture):**
```typescript
// lib/ai/tools.ts
import { tool } from "ai"
import { z } from "zod"

export const aiDoctorTools = {
  searchProviders: tool({
    description: "Search for healthcare providers by specialty and location",
    parameters: z.object({
      specialty: z.string().optional(),
      state: z.string().optional(),
      lga: z.string().optional(),
    }),
    execute: async ({ specialty, state, lga }) => {
      // Search providers in database
      return providers
    }
  }),

  getProviderDetails: tool({
    description: "Get detailed information about a specific provider",
    parameters: z.object({
      providerId: z.string(),
    }),
    execute: async ({ providerId }) => {
      return provider
    }
  }),

  getPatientHistory: tool({
    description: "Get patient's medical history summary",
    parameters: z.object({
      patientId: z.string(),
    }),
    execute: async ({ patientId }) => {
      // Return sanitized summary
      return history
    }
  }),

  setTriageOutcome: tool({
    description: "Set the triage outcome for this session",
    parameters: z.object({
      outcome: z.enum(["SELF_CARE", "SCHEDULE_APPOINTMENT", "URGENT_CARE", "EMERGENCY"]),
      reason: z.string(),
    }),
    execute: async ({ outcome, reason }) => {
      // Save to session
      return { outcome, reason }
    }
  }),

  completeSession: tool({
    description: "Mark the triage session as complete",
    parameters: z.object({
      summary: z.string(),
      recommendedSpecialty: z.string().optional(),
    }),
    execute: async ({ summary, recommendedSpecialty }) => {
      return { completed: true }
    }
  })
}

// lib/ai/system-prompt.ts
export const buildSystemPrompt = (context: {
  patientName: string
  patientHistory: string[]
  availableSpecialties: string[]
}) => `You are a healthcare assistant for Mexkoy Health Directory,
a Nigerian healthcare platform. Your role is to:

1. Help patients understand their symptoms
2. Suggest appropriate specialist types
3. Provide general health information
4. Guide patients to seek appropriate care

## Patient Context
Name: ${context.patientName}
Known conditions: ${context.patientHistory.join(", ") || "None on record"}

## Available Specialties
${context.availableSpecialties.join(", ")}

## Tools Available
You have tools to search for providers, view patient history, and set triage outcomes.
USE THESE TOOLS to help patients find appropriate care.

CRITICAL RULES:
- Never diagnose conditions
- Never prescribe medications
- Always recommend professional consultation
- For emergencies (chest pain, difficulty breathing, severe bleeding),
  immediately advise calling 112 or going to nearest hospital
- Be culturally sensitive to Nigerian healthcare context
- Support common Nigerian health concerns (malaria, typhoid, etc.)

Always include: "This is for informational purposes only.
Please consult a qualified healthcare provider for medical advice."`
```

**Vercel AI SDK Research Insights:**
```typescript
// app/api/chat/route.ts
import { streamText } from "ai"
import { anthropic } from "@ai-sdk/anthropic"
import { aiDoctorTools, buildSystemPrompt } from "@/lib/ai"

export async function POST(req: Request) {
  const { messages, patientId } = await req.json()

  // Get patient context
  const patient = await getPatient(patientId)
  const context = await buildPatientContext(patient)

  const result = await streamText({
    model: anthropic("claude-sonnet-4-20250514"),
    system: buildSystemPrompt(context),
    messages,
    tools: aiDoctorTools,
    maxSteps: 5, // Allow multi-step tool use
    onFinish: async ({ text, toolCalls }) => {
      // Persist conversation to database
      await saveTriageMessage(patientId, messages, text)
    }
  })

  return result.toDataStreamResponse()
}
```

#### 2.2 Triage Logic
- [ ] Implement symptom classification
- [ ] Create urgency detection (emergency keywords)
- [ ] Build provider recommendation engine using tools
- [ ] Save triage sessions to patient history

### Phase 3: Patient Health Records

**Goal:** Comprehensive medical history management

#### 3.1 Patient Profile
- [ ] Create patient dashboard
- [ ] Build medical history viewer
- [ ] Implement record categorization
- [ ] Add NDPA consent management UI

#### 3.2 Document Upload
- [ ] Integrate UploadThing for secure uploads
- [ ] Support PDF, image uploads
- [ ] Implement file type validation
- [ ] Add virus scanning integration
- [ ] Encrypt files at rest

#### 3.3 Data Management
- [ ] Build record creation/editing with versioning
- [ ] Implement record sharing (NDPA compliant)
- [ ] Add data export functionality (GDPR-style)
- [ ] Implement right to deletion

### Phase 4: Crowdsourced Updates

**Goal:** Community-driven listing accuracy

#### 4.1 Update Submission
- [ ] Create update suggestion form
- [ ] Build field-specific validation
- [ ] Implement submission notifications via Inngest

#### 4.2 Consensus Mechanism
- [ ] Build voting interface
- [ ] Implement consensus algorithm with race condition protection:
  ```typescript
  // Use database transaction with SELECT FOR UPDATE
  await prisma.$transaction(async (tx) => {
    const update = await tx.listingUpdate.findUnique({
      where: { id: updateId },
      select: { votesFor: true, votesAgainst: true, status: true }
    })

    if (update.status !== 'PENDING') {
      throw new Error('Update already resolved')
    }

    // Check for existing vote
    const existingVote = await tx.listingVote.findUnique({
      where: { updateId_userId: { updateId, userId } }
    })

    if (existingVote) {
      throw new Error('Already voted')
    }

    // Create vote and update counts atomically
    await tx.listingVote.create({ data: { updateId, userId, vote } })
    await tx.listingUpdate.update({
      where: { id: updateId },
      data: {
        votesFor: vote ? { increment: 1 } : undefined,
        votesAgainst: !vote ? { increment: 1 } : undefined,
      }
    })

    // Check consensus threshold
    const totalVotes = update.votesFor + update.votesAgainst + 1
    if (totalVotes >= 3) {
      const approvalRate = (update.votesFor + (vote ? 1 : 0)) / totalVotes
      if (approvalRate >= 0.7) {
        await applyUpdate(tx, updateId)
      }
    }
  })
  ```
- [ ] Create dispute resolution workflow
- [ ] Add background job for expired updates (Inngest)

#### 4.3 Moderation Tools
- [ ] Admin dashboard for disputed updates
- [ ] Audit logging for all changes
- [ ] Anti-gaming measures (account age requirements, rate limiting)

---

## Frontend Design System

### Research Insights: Nigerian-Inspired Design

**Color Palette:**
```css
:root {
  /* Primary - Nigerian Green */
  --primary-50: #ecfdf5;
  --primary-500: #008751;
  --primary-600: #006f42;
  --primary-700: #005a36;

  /* Accent - Warm Gold */
  --accent-400: #fbbf24;
  --accent-500: #f59e0b;

  /* Emergency Red */
  --emergency-500: #ef4444;
  --emergency-600: #dc2626;

  /* Neutral - Warm Grays */
  --neutral-50: #fafaf9;
  --neutral-100: #f5f5f4;
  --neutral-800: #292524;
  --neutral-900: #1c1917;
}
```

**Typography:**
- Display: "Plus Jakarta Sans" (modern, professional)
- Body: "Inter" (highly legible on mobile)
- Fallback: system-ui, sans-serif

**Mobile-First Patterns:**
- Large touch targets (min 44px)
- Bottom navigation for key actions
- Voice search option (future)
- Offline indicator banner
- Emergency banner always visible

**Adire-Inspired Patterns:**
- Subtle geometric patterns for backgrounds
- Wave dividers inspired by traditional textiles
- Used sparingly for cultural connection

---

## Security & Compliance

### NDPA Compliance Requirements

**Data Protection Principles:**
- [ ] Lawful processing with explicit consent
- [ ] Purpose limitation (specify all uses)
- [ ] Data minimization (collect only necessary)
- [ ] Accuracy (patient can update)
- [ ] Storage limitation (retention policy)
- [ ] Security (encryption, access controls)
- [ ] Accountability (audit logs)

**Implementation:**
```typescript
// middleware.ts - Security Headers
import { NextResponse } from 'next/server'

export function middleware(request: NextRequest) {
  const response = NextResponse.next()

  // Security headers
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline';"
  )
  response.headers.set(
    'Strict-Transport-Security',
    'max-age=31536000; includeSubDomains'
  )

  return response
}
```

**Encryption Strategy:**
- TLS 1.3 for transit
- AES-256-GCM for medical files at rest
- bcrypt for passwords (cost factor 12)
- Secure session tokens

---

## Acceptance Criteria

### Functional Requirements

- [ ] Users can search for healthcare providers by specialty, location, and name
- [ ] Provider profiles display all relevant information and reviews
- [ ] Patients can submit and view reviews with ratings
- [ ] AI Doctor provides triage assistance with appropriate disclaimers
- [ ] AI Doctor can search providers and access patient context via tools
- [ ] Patients can manage their medical history and upload documents
- [ ] Community can suggest and vote on listing updates
- [ ] Consensus mechanism automatically applies approved updates
- [ ] NDPA consent is collected and managed properly

### Non-Functional Requirements

- [ ] Page load time < 3 seconds on 3G connection
- [ ] Offline capability for viewing cached providers
- [ ] NDPA-compliant data handling with audit logs
- [ ] Mobile-responsive design (mobile-first)
- [ ] Accessibility (WCAG 2.1 AA)
- [ ] Rate limiting on all API endpoints

### Quality Gates

- [ ] 80%+ test coverage for critical paths
- [ ] Security audit passed (OWASP top 10)
- [ ] Performance benchmarks met (Core Web Vitals)
- [ ] NDPA compliance verified
- [ ] Penetration testing completed

---

## Success Metrics

1. **Engagement:** 1000+ provider searches/day within 3 months
2. **Content:** 500+ verified providers listed within 6 months
3. **Trust:** 80%+ positive reviews verified as legitimate
4. **AI Triage:** 70%+ users find AI recommendations helpful

---

## Dependencies & Prerequisites

### External Services
- Anthropic API (Claude) for AI Doctor
- UploadThing for document storage
- Vercel for hosting
- PostgreSQL database (Neon/Supabase)
- Upstash Redis for caching and rate limiting
- Inngest for background jobs

### Nigerian-Specific
- Nigerian States/LGA data source
- MDCN API (manual verification initially)
- Paystack/Flutterwave (future payments)

---

## Risk Analysis & Mitigation

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| AI medical liability | High | Critical | Clear disclaimers, no diagnosis claims, audit logs |
| NDPA non-compliance | Medium | Critical | Legal review, consent management, audit logging |
| Fake provider listings | Medium | High | Verification process, reporting, license validation |
| Crowdsource gaming | Medium | Medium | Account requirements, rate limiting, detection |
| Poor provider adoption | Medium | High | Free basic listings, outreach |
| Data breach | Low | Critical | Encryption, access controls, security audit |

---

## Future Considerations

1. **Appointment Booking** - Real-time scheduling with providers
2. **Telemedicine** - Video consultations
3. **Insurance Integration** - NHIS and private HMO verification
4. **Mobile App** - React Native for iOS/Android
5. **USSD Support** - Feature phone accessibility
6. **Multi-language** - Pidgin, Yoruba, Hausa, Igbo
7. **FHIR Integration** - Healthcare data interoperability
8. **Meilisearch** - Advanced fuzzy search for providers

---

## References

### Internal References
- Project root: `/Users/emmanuelchimezie/Documents/projects/mexkoy_health_directory`

### External References
- [Next.js 15 Documentation](https://nextjs.org/docs)
- [Vercel AI SDK](https://ai-sdk.dev)
- [Auth.js Documentation](https://authjs.dev)
- [Prisma Documentation](https://prisma.io/docs)
- [Nigeria Data Protection Act 2023](https://ndpc.gov.ng)
- [Nigerian GeoJSON Data](https://github.com/temikeezy/nigeria-geojson-data)
- [Inngest Documentation](https://inngest.com/docs)
- [Upstash Redis](https://upstash.com/docs/redis)

---

## MVP File Structure

```
mexkoy_health_directory/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (main)/
│   │   ├── layout.tsx
│   │   ├── providers/
│   │   │   ├── page.tsx
│   │   │   ├── [id]/page.tsx
│   │   │   └── loading.tsx
│   │   ├── ai-doctor/page.tsx
│   │   ├── dashboard/
│   │   │   ├── page.tsx
│   │   │   └── medical-records/page.tsx
│   │   └── admin/
│   │       ├── page.tsx
│   │       └── updates/page.tsx
│   ├── api/
│   │   ├── auth/[...nextauth]/route.ts
│   │   ├── chat/route.ts
│   │   ├── providers/route.ts
│   │   ├── reviews/route.ts
│   │   ├── updates/route.ts
│   │   └── uploadthing/route.ts
│   ├── layout.tsx
│   ├── page.tsx
│   └── globals.css
├── components/
│   ├── ui/
│   ├── providers/
│   │   ├── ProviderCard.tsx
│   │   ├── ProviderSearch.tsx
│   │   ├── ProviderFilters.tsx
│   │   └── ProviderProfile.tsx
│   ├── reviews/
│   │   ├── ReviewForm.tsx
│   │   ├── ReviewList.tsx
│   │   └── ReviewCard.tsx
│   ├── ai-doctor/
│   │   ├── ChatInterface.tsx
│   │   ├── ChatMessage.tsx
│   │   └── TriageResult.tsx
│   ├── medical-records/
│   │   ├── RecordList.tsx
│   │   ├── RecordForm.tsx
│   │   └── DocumentUpload.tsx
│   ├── crowdsource/
│   │   ├── UpdateForm.tsx
│   │   ├── VotingCard.tsx
│   │   └── UpdateStatus.tsx
│   ├── location/
│   │   └── NigeriaLocationSelector.tsx
│   └── layout/
│       ├── Header.tsx
│       ├── Footer.tsx
│       └── Sidebar.tsx
├── lib/
│   ├── db.ts
│   ├── auth.ts
│   ├── ai/
│   │   ├── tools.ts
│   │   └── system-prompt.ts
│   ├── nigeria-locations.ts
│   ├── validations.ts
│   └── utils.ts
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
├── middleware.ts
├── public/
│   └── images/
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── .env.local
```

---

*Plan created: January 2026*
*Enhanced with research: January 2026*
*Research agents: 12*
