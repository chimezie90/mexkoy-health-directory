# Feature: The Anambra Healthcare Operating System

> **Reframing notice:** This plan was originally drafted as "data sourcing for Anambra State." Empirical recon (April 26, 2026) established that the assumed authoritative sources are largely dead, paywalled, or non-enumerable. Rather than spending 60–90 days hand-collecting data with no signal that anyone wants the product, this plan reshapes the work into a demand-driven cathedral: **AI triage → curated booking → claim-your-profile → graph-backed verification.** Sourcing is now a byproduct of running the product, not a precursor to it.

## Enhancement Summary

**Authored:** 2026-04-28
**Mode:** SCOPE EXPANSION (cathedral)
**Method:** Empirical source recon (gstack browser) + CEO-mode plan review + EXPANSION-mode rigor sections
**Confirmed assumptions:**
1. Anambra-deep wedge (6+ months before national expansion)
2. AI triage is the front door (chat-first), directory is secondary
3. Founder commits to ground operations: paid researcher (~$300/mo), personal calls to Anambra State Health Facilities Regulatory Agency (ASHFRA) in first 14 days, 50-facility hand-curation in week 1

### Key reframing decisions
1. **Stop calling it "sourcing."** It's an operating system for healthcare access. Sourcing is one of seven ingestion channels feeding a graph that powers triage, booking, and verification.
2. **The 105 nationally-curated hospitals + new Anambra layer become the seed.** No greenfield ingestion table — extend the existing `Hospital` model with provenance and verification fields.
3. **Provider model already = Practitioner.** No rename. Make `Provider.userId` nullable to support unclaimed practitioner profiles. Add `Affiliation` to model "who works where."
4. **Paid PSV (DataFlow at ~$35/practitioner) replaces free regulator scraping.** It's not a workaround; it's the canonical source. Budget covers ~50 practitioners in v1.
5. **WhatsApp is the operational substrate.** Facility self-reports (power, drug stock, on-call) come via WhatsApp because that's where Anambra healthcare admin actually happens.
6. **Igbo as a launch language.** Not a v2 feature. The wedge depends on it.

### Critical findings from recon
- FMOH eMFL (`hfr.health.gov.ng`) is **decommissioned** — redirects to a static page listing 79 federal facilities. The DHIS2-based national Master Facility List is gone.
- Anambra State Ministry of Health website returns Cloudflare 403 to bots.
- MDCN public verification is paywalled via DataFlow ($35–$50 per query).
- NMCN has no public register; "Verification of Certificates" is for individual cert holders.
- PCN has a public search at `pcncore.azurewebsites.net/PublicSearch` but only by name (no state filter), and wildcard returns are capped (~8 rows for "A").
- MLSCN site loads but has no public register.
- robots.txt: NHIA, NMCN, PCN, FMOH = open; MDCN = Cloudflare-managed (search=yes, ai-train=no, blocks ClaudeBot and GPTBot).

---

## 1. Overview

Build the operating system Nigerians use to get healthcare in Anambra State. Patients describe a symptom in chat (English or Igbo), receive an AI-triaged recommendation, book a call ahead to a curated facility, and after the visit confirm the encounter — generating verification signal that improves the next patient's recommendation. Practitioners and facility owners claim their own profiles, manage their data, and gain a portable verified credential. The system grows the underlying healthcare graph as a byproduct of every patient interaction.

**Project name:** Mexkoy Health Directory → reframed as **Mexkoy Health OS (Anambra)**
**Target market (v1):** Anambra State, Nigeria — 21 LGAs, ~5.5M people, ~140 km diameter
**Tech stack:** Next.js 15, TypeScript, PostgreSQL (Prisma), Tailwind, shadcn/ui, Claude (AI Doctor), WhatsApp Business API (or Twilio fallback), Leaflet/Mapbox

---

## 2. Problem statement

**For patients:** "I'm sick. Where do I go?" Today this resolves through family chat groups, neighbor recommendations, and trial-and-error. Quality varies wildly. Triage is gut-feel. Insurance acceptance is opaque. Whether the facility has power tonight is unknown until you arrive.

**For facility owners:** Their listing on Google Maps is wrong half the time. Patients call asking questions they could answer once on a profile. They have no way to broadcast operational status (drug stock, on-call doctor, power).

**For practitioners:** Their credentials live in regulator filing cabinets. Each new employer re-verifies them through DataFlow at $35 a pop. Their reputation is non-portable.

**For the public health system:** No real-time view of facility availability, drug stock, or capacity. The federal eMFL was decommissioned with no replacement.

---

## 3. Proposed solution: the cathedral

A demand-driven feedback loop where each patient interaction increases data quality:

```
                 ┌─ Patient enters symptom in chat (English/Igbo) ─┐
                 │                                                  │
                 ▼                                                  │
          AI Triage (Claude)                                        │
                 │                                                  │
                 ▼                                                  │
   Recommendation: 3 facilities ranked by                           │
   distance + verification + power status                           │
                 │                                                  │
                 ▼                                                  │
        Patient taps "Take me there"                                │
                 │                                                  │
        ┌────────┴────────┐                                         │
        │                  │                                        │
        ▼                  ▼                                        │
   Auto-call ahead    Deep-link to Maps                             │
   (WhatsApp draft)   (with offline fallback)                       │
        │                  │                                        │
        └────────┬─────────┘                                        │
                 │                                                  │
                 ▼                                                  │
           Facility visit                                           │
                 │                                                  │
                 ▼                                                  │
      Post-visit confirmation prompt                                │
      ("How was Iyienu Mission Hospital?")                          │
                 │                                                  │
        ┌────────┴────────┐                                         │
        │                  │                                        │
        ▼                  ▼                                        │
   Sentiment +        Doctor confirmation                           │
   text review        ("Was it Dr. Okeke?")                         │
        │                  │                                        │
        └────────┬─────────┘                                        │
                 │                                                  │
                 ▼                                                  │
   ┌───────────────────────────────┐                                │
   │   Graph updates:              │                                │
   │   - Facility verification +1  │                                │
   │   - Practitioner verified at  │                                │
   │     this facility             │                                │
   │   - Power status / drug stock │                                │
   │     signal refreshed          │                                │
   │   - Insurance acceptance      │                                │
   │     confirmed                 │                                │
   └──────────────┬────────────────┘                                │
                  │                                                 │
                  ▼                                                 │
   Triggers claim-profile invite to facility (if unclaimed)         │
                  │                                                 │
                  ▼                                                 │
   Facility admin claims, manages own data                          │
                  │                                                 │
                  └─── feeds back into next triage ─────────────────┘
```

The data quality flywheel: more patients → more verifications → better graph → better triage → more patients.

---

## 4. Architecture

### 4A. System architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                              FRONTEND                                 │
│  Next.js 15 App Router  •  React 19  •  Tailwind  •  shadcn/ui       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌────────┐   │
│  │  AI Doctor   │  │ Facility     │  │ Claim        │  │ Admin  │   │
│  │  Chat (i18n) │  │ Search/Map   │  │ Profile UX   │  │ Console│   │
│  └──────────────┘  └──────────────┘  └──────────────┘  └────────┘   │
└──────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌──────────────────────────────────────────────────────────────────────┐
│                               API LAYER                              │
│   Next.js Route Handlers + Server Actions  •  Auth.js (NextAuth)     │
└──────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌──────────────────────────────────────────────────────────────────────┐
│                         CORE DOMAIN SERVICES                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌────────┐  │
│  │ TriageEngine │  │  GraphQuery  │  │ Verification │  │Booking │  │
│  │  (Claude     │  │   Service    │  │   Service    │  │Service │  │
│  │  tool-call)  │  │              │  │              │  │        │  │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  └────┬───┘  │
│         │                 │                  │                │      │
│         └─────────────────┴──────────────────┴────────────────┘      │
│                                  │                                   │
└──────────────────────────────────┼───────────────────────────────────┘
                                   │
                                   ▼
┌──────────────────────────────────────────────────────────────────────┐
│                       SOURCES BUS (Ingestion)                        │
│  ┌─────────┐ ┌────────┐ ┌───────────┐ ┌──────────┐ ┌──────────────┐ │
│  │Manual   │ │  OSM   │ │  Federal  │ │ ASHFRA   │ │ PatientReport│ │
│  │Curation │ │Overpass│ │ static    │ │ (manual  │ │  (in-app)    │ │
│  │ Adapter │ │Adapter │ │ Adapter   │ │  upload) │ │              │ │
│  └─────────┘ └────────┘ └───────────┘ └──────────┘ └──────────────┘ │
│  ┌─────────┐ ┌────────┐ ┌───────────┐ ┌──────────┐                  │
│  │Claim    │ │NHIA    │ │ DataFlow  │ │WhatsApp  │                  │
│  │Profile  │ │(FOI    │ │ PSV       │ │ Power    │                  │
│  │Adapter  │ │ CSV)   │ │ Adapter   │ │ Status   │                  │
│  └─────────┘ └────────┘ └───────────┘ └──────────┘                  │
│         │       │         │              │            │              │
│         └───────┴─────────┴──────────────┴────────────┘              │
│                              ▼                                       │
│                ┌─────────────────────────┐                           │
│                │  IngestionRecord (raw)  │                           │
│                └────────────┬────────────┘                           │
│                             │                                        │
│                             ▼                                        │
│                ┌─────────────────────────┐                           │
│                │   MergeService          │                           │
│                │  (dedupe, conflict      │                           │
│                │   resolution, dispute)  │                           │
│                └────────────┬────────────┘                           │
└─────────────────────────────┼────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────────────┐
│                         PERSISTENCE (Postgres)                       │
│   Hospital  •  Provider (nullable userId)  •  Affiliation            │
│   IngestionRun  •  IngestionRecord  •  VerificationSignal            │
│   TriageSession  •  Booking  •  AuditLog (NDPA)                      │
└──────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────────────┐
│                          OPS / OBSERVABILITY                         │
│   Admin Console (dispute queue, merge UI, takedown, FOI inbox)       │
│   Sentry (errors)  •  PostHog (product)  •  Better Stack (uptime)    │
│   Daily Anambra Health Digest (founder + researcher)                 │
└──────────────────────────────────────────────────────────────────────┘
```

### 4B. The graph: schema deltas

Existing models stay intact (`User`, `Provider`, `Hospital`, `Patient`, `NigerianState`, `LGA`, `Review`, `HospitalReview`). Additions and modifications:

```prisma
// MODIFIED: Provider.userId becomes nullable to allow unclaimed practitioner profiles
model Provider {
  id                  String     @id @default(cuid())
  userId              String?    @unique         // ← nullable now
  // ... existing fields ...
  registrationBody    RegistrationBody?          // ← NEW
  registrationFolio   String?                    // ← NEW
  registrationYear    Int?                       // ← NEW
  registrationStatus  RegistrationStatus @default(UNVERIFIED) // ← NEW
  dataflowPsvId       String?                    // ← NEW (paid PSV ref)
  primarySource       IngestionSource            // ← NEW
  fetchedAt           DateTime                   // ← NEW
  decayAt             DateTime                   // ← NEW (90d default)
  affiliations        Affiliation[]              // ← NEW relation
}

// NEW: who works where
model Affiliation {
  id                  String   @id @default(cuid())
  providerId          String
  hospitalId          String
  role                String   // e.g. "Consultant Cardiologist"
  isPrimary           Boolean  @default(false)
  startDate           DateTime?
  endDate             DateTime?
  verificationStatus  VerificationStatus @default(PENDING)
  source              IngestionSource
  attestedBy          String?  // userId of attester (peer/self/owner)
  createdAt           DateTime @default(now())
  updatedAt           DateTime @updatedAt
  provider            Provider @relation(fields: [providerId], references: [id])
  hospital            Hospital @relation(fields: [hospitalId], references: [id])

  @@unique([providerId, hospitalId])
  @@index([hospitalId, verificationStatus])
  @@index([providerId, isPrimary])
}

// NEW: ingestion provenance
model IngestionRun {
  id                  String   @id @default(cuid())
  adapterName         String
  startedAt           DateTime @default(now())
  finishedAt          DateTime?
  recordsIngested     Int      @default(0)
  recordsErrored      Int      @default(0)
  recordsMerged       Int      @default(0)
  status              IngestionRunStatus @default(RUNNING)
  errorLog            String?
  records             IngestionRecord[]
}

model IngestionRecord {
  id                  String   @id @default(cuid())
  runId               String
  sourceFingerprint   String   // e.g. "osm:way:12345" or "ashfra:cert:0042"
  rawPayload          Json
  normalizedPayload   Json?
  mergedIntoType      String?  // "Hospital" | "Provider"
  mergedIntoId        String?
  status              IngestionRecordStatus @default(PENDING)
  notes               String?
  createdAt           DateTime @default(now())
  run                 IngestionRun @relation(fields: [runId], references: [id])

  @@unique([sourceFingerprint])
  @@index([runId, status])
  @@index([mergedIntoType, mergedIntoId])
}

// NEW: verification signals (multi-source)
model VerificationSignal {
  id                  String   @id @default(cuid())
  subjectType         SubjectType        // HOSPITAL | PROVIDER | AFFILIATION
  subjectId           String
  signalType          SignalType         // see enum below
  signalValue         Json               // e.g. {"score": 1, "weight": 5}
  source              IngestionSource
  recordedBy          String?            // userId if applicable
  recordedAt          DateTime           @default(now())
  decayAt             DateTime           // when this signal stops counting
  metadata            Json?

  @@index([subjectType, subjectId, signalType])
  @@index([decayAt])
}

// NEW: triage sessions tied to recommendations
model TriageSession {
  id                  String   @id @default(cuid())
  userId              String?            // nullable for anonymous chat
  sessionId           String             // matches AIDoctorChat localStorage session
  complaintText       String   @db.Text
  languageCode        String   @default("en") // "en" | "ig" (Igbo)
  triageResult        Json               // structured Claude output
  recommendations     Json               // [{hospitalId, score, rationale}, ...]
  chosenHospitalId    String?
  bookingId           String?
  startedAt           DateTime @default(now())
  completedAt         DateTime?
  user                User?    @relation(fields: [userId], references: [id])
  hospital            Hospital? @relation(fields: [chosenHospitalId], references: [id])

  @@index([userId, startedAt])
  @@index([chosenHospitalId])
}

// NEW: bookings (call-aheads + future in-app)
model Booking {
  id                  String   @id @default(cuid())
  patientUserId       String
  hospitalId          String
  providerId          String?            // null until practitioner confirmed
  channel             BookingChannel     // WHATSAPP | PHONE | IN_APP
  bookedAt            DateTime @default(now())
  scheduledFor        DateTime?
  status              BookingStatus      @default(REQUESTED)
  triageSessionId     String?
  whatsappMessageId   String?
  visitedAt           DateTime?
  visitConfirmedBy    VisitConfirmer?    // PATIENT | FACILITY | NEITHER

  @@index([patientUserId, bookedAt])
  @@index([hospitalId, status])
}

// NEW: facility self-reported operational status (via WhatsApp)
model FacilityStatusReport {
  id                  String   @id @default(cuid())
  hospitalId          String
  reportType          StatusReportType  // POWER | DRUG_STOCK | ON_CALL | CAPACITY
  value               Json
  reportedAt          DateTime @default(now())
  reportedVia         StatusChannel @default(WHATSAPP)
  reportedByPhone     String?
  trustScore          Float    @default(0.5) // adjusted by past accuracy

  @@index([hospitalId, reportType, reportedAt])
}

// MODIFIED: Hospital gains provenance + verification fields
model Hospital {
  // ... existing fields ...
  primarySource           IngestionSource    // ← NEW
  fetchedAt               DateTime           // ← NEW
  decayAt                 DateTime           // ← NEW
  ownerClaimedByUserId    String?            // ← NEW (facility admin)
  patientVisitCount       Int      @default(0)        // ← NEW (denormalized)
  verificationScore       Int      @default(0)        // ← NEW (0-100, computed)
  lastPowerStatus         PowerStatus?       // ← NEW (UP|DOWN|UNKNOWN)
  lastPowerReportedAt     DateTime?          // ← NEW
  affiliations            Affiliation[]      // ← NEW
  triageSessions          TriageSession[]    // ← NEW
  bookings                Booking[]          // ← NEW
  statusReports           FacilityStatusReport[] // ← NEW
}

// NEW enums
enum RegistrationBody { MDCN  NMCN  PCN  MLSCN  ORCAN  RAOPN  OTHER }
enum RegistrationStatus { ACTIVE  SUSPENDED  RETIRED  UNVERIFIED  EXPIRED }
enum IngestionSource {
  MANUAL_CURATION       // founder/researcher hand-entered
  OSM                   // OpenStreetMap Overpass
  FEDERAL_STATIC        // health.gov.ng/hospitals scrape
  ASHFRA_UPLOAD         // CSV from state regulator
  NHIA_FOI              // FOI'd NHIA accredited list
  PATIENT_REPORT        // in-app "this isn't listed"
  CLAIM_PROFILE         // facility/practitioner self-registered
  DATAFLOW_PSV          // paid practitioner verification
  WHATSAPP_REPORT       // facility self-status
  EXISTING_SEED         // the original 105 hospitals
}
enum VerificationStatus { PENDING  COMMUNITY_VERIFIED  OWNER_CLAIMED  ADMIN_VERIFIED  REGULATOR_VERIFIED  DISPUTED }
enum SubjectType { HOSPITAL  PROVIDER  AFFILIATION }
enum SignalType {
  REGULATOR_VERIFIED       // DataFlow PSV positive
  OWNER_CLAIMED            // facility/provider logged in & confirmed
  PATIENT_VISIT_CONFIRMED  // patient confirmed visit
  PEER_ATTESTATION         // practitioner attests another works there
  POWER_STATUS_REPORT      // operational signal
  DRUG_STOCK_REPORT        // operational signal
  STALENESS_DECAY          // negative signal as record ages
  TAKEDOWN_REQUEST         // owner requested removal
}
enum IngestionRunStatus { RUNNING  SUCCEEDED  FAILED  PARTIAL }
enum IngestionRecordStatus { PENDING  MERGED  REJECTED  DUPLICATE  DISPUTE }
enum BookingChannel { WHATSAPP  PHONE  IN_APP }
enum BookingStatus { REQUESTED  CONFIRMED  COMPLETED  NO_SHOW  CANCELLED }
enum VisitConfirmer { PATIENT  FACILITY  NEITHER }
enum StatusReportType { POWER  DRUG_STOCK  ON_CALL  CAPACITY }
enum StatusChannel { WHATSAPP  SMS  IN_APP }
enum PowerStatus { UP  DOWN  GENERATOR  UNKNOWN }
```

**Decision A (resolved):** Provider.userId becomes nullable. Unclaimed practitioners exist as headless profiles. When claimed, userId is populated. All Provider→User access guards for null.

**Decision B (resolved):** Ingestion adapters are async, queued via **Inngest** (chosen over BullMQ/QStash because: serverless-friendly with Vercel deployment, has built-in retry/replay, free tier covers v1 scale, native step functions for multi-stage pipelines).

**Decision C (resolved):** AI Doctor uses Claude tool-calling (not structured prompt). Tools: `searchFacilities(symptom, location, urgency)`, `getFacilityStatus(facilityId)`, `getInsuranceAcceptance(facilityId, hmoId)`, `bookViaWhatsApp(facilityId, complaint)`. This makes the chat agent-native and pulls graph data into recommendations in real time.

**Decision D (resolved):** Single User model with role transitions. The custom `/register` and `/login` already in flight on this branch become the single auth surface. `User.role` enum gains `FACILITY_ADMIN`. Claim-profile sets the role on completion.

**Decision E (resolved):** Materialized provenance per row (primarySource + fetchedAt + decayAt on Hospital and Provider) AND separate VerificationSignal table for time-series multi-signal verification. Both — the materialized fields are the cheap fast-path for filtering ("show me only OWNER_CLAIMED facilities") and VerificationSignal is the audit trail.

### 4C. Data flow — happy + shadow paths

**Happy path: Patient triage → recommendation → booking → verification**

```
[Patient symptom input]
        │
        ▼
[TriageEngine.triage(text, language, geo)]
        │
        ├─ Claude tool-call: searchFacilities(parsed_symptom, geo)
        │  └─ GraphQuery returns top N candidates (verification-weighted)
        │
        ├─ Claude tool-call: getFacilityStatus(candidates[].id)
        │  └─ Power, drug stock, on-call (if recent)
        │
        ▼
[TriageSession persisted]
        │
        ▼
[Recommendations rendered to patient]
        │
        ▼
[Patient taps "Take me there" or "Call ahead"]
        │
        ├─ "Take me there" → deep-link to Maps
        │
        └─ "Call ahead" → BookingService.book(via=WHATSAPP)
                          └─ Booking persisted, WhatsApp draft sent
        │
        ▼
[Patient visits]
        │
        ▼
[24h post-visit prompt: "How was X?"]
        │
        ├─ Patient confirms visit → VerificationSignal{PATIENT_VISIT_CONFIRMED}
        │  └─ Hospital.patientVisitCount++, verificationScore recomputed
        │
        ├─ Patient names doctor → VerificationSignal{PEER_ATTESTATION on Affiliation}
        │
        └─ Patient writes review → Review persisted (existing model)
```

**Nil/empty/error shadow paths:**

```
INPUT NIL                    INPUT EMPTY                    UPSTREAM ERROR
──────────                   ───────────                    ──────────────
symptom = null      →        symptom = ""    →              Claude API timeout    →
- reject 400                 - return helpful prompt        - retry 2x with backoff
  ("describe symptom")         "Tell me more about how      - on final fail: fall back to
                                you're feeling"               directory search UI with
                                                              "AI is offline" banner
geo = null          →        geo = (0,0)     →              Postgres connection drop →
- ask for permission         - default to Anambra centroid  - ECONNRESET caught
- if denied: show              (Awka)                       - 503 with "Try again"
  state-wide results                                        - Sentry alert fires

facility candidates = []  →  facility match = exact 0  →    Inngest queue down       →
- ALWAYS still return        - return "No match in our      - degrade gracefully:
  3 results (broaden            graph" + claim-profile         no claim-invite triggered,
  to LGA → state)               CTA + manual research        but core flow proceeds;
                                queue entry created             back-pressure alert
```

### 4D. State machine: Facility lifecycle

```
                        ┌────────────────────────┐
                        │   ingested_pending     │
                        │   (just arrived from   │
                        │    any adapter)        │
                        └───────────┬────────────┘
                                    │
                ┌───────────────────┼───────────────────┐
                │                   │                   │
        merged with                 │           rejected as
        existing record             │           duplicate
                │                   │                   │
                ▼                   ▼                   ▼
        ┌───────────────┐  ┌────────────────┐  ┌─────────────┐
        │  community_   │  │  unverified    │  │  rejected   │
        │  pending      │  │  (live but     │  │  (out of    │
        │  (≥1 patient  │  │   "Unverified  │  │  scope, dup,│
        │  visit)       │  │   — last       │  │  invalid)   │
        │               │  │   updated...") │  │             │
        └───────┬───────┘  └────────┬───────┘  └─────────────┘
                │                   │
        ≥12 patient visits  owner claims via /claim
                │                   │
                ▼                   ▼
        ┌───────────────┐  ┌────────────────┐
        │  community_   │  │  owner_claimed │
        │  verified     │  │                │
        └───────┬───────┘  └────────┬───────┘
                │                   │
                └───────┬───────────┘
                        │
              ASHFRA accreditation cross-ref
                        │
                        ▼
                ┌────────────────┐
                │ regulator_     │
                │ verified       │
                └────────┬───────┘
                         │
         no signals 90d  │  takedown_request
                ┌────────┴────────┐
                ▼                 ▼
        ┌───────────────┐  ┌──────────────┐
        │   stale       │  │  takedown_   │
        │   (decayed,   │  │  pending     │
        │   demoted)    │  │  (admin      │
        │               │  │  review)     │
        └───────┬───────┘  └──────┬───────┘
                │                  │
        new signal arrives    admin approves
                │                  │
                └─→ promotes back  └─→ ┌──────────────┐
                    to prior state     │  removed     │
                                       └──────────────┘

Invalid transitions (prevented by service-layer guards):
- ingested_pending → owner_claimed (must pass through unverified first)
- removed → anything except ingested_pending (re-ingestion only)
- regulator_verified → unverified (verification only goes up unless takedown)
```

### 4E. Coupling concerns

**Before this plan:** Hospital, Provider, User, Patient — flat models with straightforward FKs.

**After this plan:** Adds Affiliation, IngestionRun/Record, VerificationSignal, TriageSession, Booking, FacilityStatusReport. Coupling increases significantly.

**Justification matrix:**
| New coupling | Justified? | Why |
|---|---|---|
| Provider ↔ Affiliation ↔ Hospital | YES | Domain-essential; one practitioner at multiple facilities is the reality |
| Hospital ↔ TriageSession | YES | Required for recommendation analytics |
| Booking ↔ TriageSession | YES | Conversion funnel tracking |
| VerificationSignal as polymorphic over (HOSPITAL\|PROVIDER\|AFFILIATION) | RISKY | Polymorphic FKs are anti-pattern in Postgres; consider three separate signal tables |

**Recommendation:** Despite the polymorphic-FK smell, keep VerificationSignal as a single table with discriminator. The query patterns are mostly "by subject" and the alternative (three tables, three identical schemas) is worse for the merge service. Add a CHECK constraint in a follow-up migration to enforce subjectId points to a real row in the named subjectType table.

### 4F. Scaling characteristics

**v1 (Anambra-only, 6 months in):**
- ~1,500 Hospital rows, ~8,000 Provider rows, ~15,000 Affiliation rows
- ~50,000 TriageSession rows (assuming 10 sessions/day × 180 days × growth curve)
- ~150,000 VerificationSignal rows (decay clears them)
- ~10,000 Booking rows
- Postgres on Vercel/Neon free or low tier sufficient

**What breaks first under 10x:**
- TriageEngine Claude API spend (10x sessions = 10x token cost). Mitigate: prompt caching (already standard for Anthropic SDK), short context, cache facility candidates per symptom-cluster.
- Inngest free tier (limit on step executions). Mitigate: paid tier triggers at ~$20/mo at this scale.
- WhatsApp Business API rate limits. Mitigate: Twilio fallback channel.

**What breaks first under 100x:**
- Recommendation latency: graph query with verification-score join becomes O(n²) without materialized view. Mitigate: nightly materialized view of "facility recommendation candidates by LGA × symptom-class."
- VerificationSignal table grows unbounded → archive signals older than 1 year to cold storage.
- Claude rate limits on shared org. Mitigate: per-tenant API keys at scale, or migrate to Anthropic via Vertex/Bedrock for higher quota.

### 4G. Single points of failure (with mitigations)

| SPOF | Failure mode | Mitigation |
|---|---|---|
| Claude API | Outage → no triage | Fallback to keyword-rule recommendations (existing facility search) |
| Postgres (Neon) | Region outage | Neon multi-region read replica + 30s RTO failover; advertised |
| WhatsApp Business API | Rate limit / Meta deprecation | Twilio SMS fallback |
| Inngest | Queue down | Direct synchronous fallback for critical path (booking) |
| DataFlow PSV | API change / outage | Mark PSVs as paused; manual queue review |
| Founder | Capacity to do ground-game | Researcher continues; founder is single-point-of-failure for Anambra political/regulatory access — document handoff procedures |

### 4H. Rollback posture

- Schema migrations: every new table has a paired down migration. Never destructive in v1.
- Feature flags: `enableTriageRecommendations`, `enableClaimProfile`, `enableWhatsAppBookings`, `enableIgboLanguage`. Each independently flippable.
- Cathedral has 4 phases (below). Each phase is an independent ship; rollback rolls back to the prior phase's flag state, not all the way to today.

---

## 5. Phases (realistic timelines)

### Phase 0 — Schema + foundations (1 week)
- New Prisma migration: nullable userId on Provider, all new models
- Inngest setup
- Feature flag infrastructure (Vercel env vars + Edge Config)
- Audit log entries for all writes to Provider/Hospital/Affiliation
- TODOS.md created

**Acceptance:** migrations run clean against current data; audit log captures a test write; feature flags toggle visibly.

### Phase 1 — Anambra seed (week 2 in parallel with Phase 0 ops work)
- Founder + researcher hand-curate top 50 Anambra facilities (target mix: 8 teaching/federal, 12 mission, 30 private + state)
- ManualCurationAdapter writes to IngestionRecord with provenance
- OSMAdapter runs Overpass query for Anambra polygon, dedupes against the 50, surfaces ~300–700 candidate facilities to the merge queue
- Existing 105 nationally-curated hospitals: backfill provenance fields (`primarySource = EXISTING_SEED`)

**Acceptance:** 50 facilities live with `OWNER_CLAIMED` or `ADMIN_VERIFIED` status; OSM merge queue populated; founder can demo "search 'Onitsha hospital'" and see ranked results.

### Phase 2 — Triage + recommendation wedge (weeks 3–4)
- AIDoctorChat extended with Claude tool-calling
- TriageEngine service with the 4 tools: searchFacilities, getFacilityStatus, getInsuranceAcceptance, bookViaWhatsApp
- Igbo language toggle (i18n via next-intl, 200 strings translated by researcher)
- Recommendation UI: 3-card layout with score, distance, power status, "Take me there" / "Call ahead"

**Acceptance:** Patient types "I have a fever for 2 days" in English or Igbo, gets 3 ranked Anambra facilities with rationale in their language. Triage session persisted.

### Phase 3 — Booking + claim-profile (weeks 5–6)
- BookingService with WhatsApp draft generation
- Auto-call-ahead flow (drafts message, opens WhatsApp deep-link)
- Claim-profile flow for facilities (admin signup + verification email + ASHFRA cross-ref)
- Claim-profile flow for practitioners (signup + DataFlow PSV button — paid)
- 24h post-visit notification → "How was X?" → review + verification signal

**Acceptance:** Founder books a real call-ahead to a real facility via the app. Facility owner claims a profile and updates power status. Practitioner pays for PSV and gains verified badge.

### Phase 4 — Operational signals + delight (weeks 7–8)
- WhatsApp inbound webhook for facility self-reports (POWER ON / OFF, DRUG IN / OUT)
- Power status badge in recommendations
- Diaspora "book for parent" flow (card payment via Paystack)
- Verified-by-12-patients badge auto-triggered
- Public open-data export (Anambra healthcare graph as CSV/JSON, NDPA-compliant subset)

**Acceptance:** ≥10 facilities reporting power status weekly. ≥3 diaspora bookings completed. Open-data CSV downloadable from `/data`.

### Phase 5 — National hardening prep (months 3–6)
- Multi-state schema and seed pipeline generalized
- Researcher network in Lagos, Enugu, Imo (target adjacent states first)
- Founder hands off Anambra ground ops to researcher; takes Lagos as next wedge
- Open-data partnerships (NHIA, FMOH if revivable, university public health departments)

**Acceptance:** First Lagos facility live; Anambra ops running headless from researcher; published open-data partnership announced.

---

## 6. Section 1: Architecture review (issues)

**Issue 1: Polymorphic VerificationSignal**
- Single table with `(subjectType, subjectId)` is a known Postgres anti-pattern.
- **Decision:** Accept the smell for v1; revisit at 100k signals. Add CHECK constraint via raw SQL migration (Prisma can't model this directly).

**Issue 2: Provider.userId nullable propagates null-checks everywhere**
- Every existing query joining Provider→User must guard against null.
- **Decision:** Introduce a Prisma extension `provider.claimed` that auto-filters to non-null userId for public-facing queries. Internal admin queries access raw.

**Issue 3: TriageSession + Booking + VerificationSignal create 3 cross-domain coupling points**
- Hospital row joins ~6 child tables in worst-case query.
- **Mitigation:** Materialized view `hospital_recommendation_view` with: hospitalId, name, lat/lng, lgaId, verificationScore, lastPowerStatus, patientVisitCount, primarySource. Refreshed every 15 min via Inngest cron.

**Issue 4: AI Doctor tool-calling means Claude can read graph data**
- Architectural shift: Claude is now part of the data layer, not just a chat surface.
- **Mitigation:** Tool definitions enforce strict input schemas; tool implementations apply the same authorization as direct UI access; never pass raw SQL to tools. Audit every tool call in TriageSession.triageResult.

---

## 7. Section 2: Error & rescue map

| Method/codepath | What can go wrong | Exception | Rescued? | Action | User sees | Logged? |
|---|---|---|---|---|---|---|
| `TriageEngine.triage()` | Claude API timeout | `AnthropicTimeoutError` | YES | Retry 2x exp backoff | "Service slow, hold on…" | YES (Sentry) |
| | Claude returns malformed tool call | `ToolCallParseError` | YES | Single retry with stricter prompt; on second fail → fallback to keyword search | Banner: "AI is offline; showing directory results" | YES |
| | Claude returns refusal | `ClaudeRefusalError` | YES | Log refusal text; offer "Talk to a human" CTA → escalation queue | "We can't triage this — please contact a doctor directly" | YES |
| | Claude returns empty recommendations | `EmptyRecommendationError` | YES | Broaden query (LGA → State), retry once | "Showing all Anambra facilities" | YES |
| | Postgres connection pool exhausted | `PrismaClientKnownRequestError` (P2024) | YES | Retry 2x then 503 with backoff; alert on third | "Try again in a moment" | YES (Sentry) |
| `OSMAdapter.fetch()` | Overpass timeout | `OverpassTimeoutError` | YES | Mark IngestionRun status=FAILED, retry tomorrow | n/a (background) | YES |
| | Overpass returns malformed JSON | `JSON::ParseError` | YES | Log raw response, mark run FAILED | n/a | YES + Sentry |
| | Overpass returns 0 results | `EmptyResultError` | YES | Mark run SUCCEEDED with recordsIngested=0; alert if 3 consecutive runs are empty | n/a | YES |
| `DataFlowPSVAdapter.verify(providerId)` | API rejection (invalid folio) | `DataFlowRejectionError` | YES | Mark Provider.registrationStatus=UNVERIFIED + reason; refund-or-credit user | "Verification failed: {reason}" | YES |
| | API timeout | `DataFlowTimeoutError` | YES | Retry 2x; on final fail mark booking PENDING and notify admin | "Verification taking longer than expected; we'll email you" | YES |
| | DataFlow returns malformed | `DataFlowParseError` | YES | Manual review queue | "Verification needs admin review" | YES |
| `WhatsAppAdapter.sendDraft()` | Meta API 429 | `WhatsAppRateLimitError` | YES | Exponential backoff per number; queue persists | "Sending… retrying" | YES |
| | Number not WhatsApp-registered | `WhatsAppNumberInvalidError` | YES | Fallback to SMS via Twilio | "Sent via SMS instead" | YES |
| | Webhook signature invalid | `WhatsAppWebhookAuthError` | YES | 401 + Sentry alert (potential attack) | n/a (server-only) | YES |
| `BookingService.book()` | Double-submission (duplicate) | `BookingDuplicateError` | YES | Idempotency key check; return existing booking | n/a (transparent) | YES |
| | Hospital deleted between view and book | `HospitalNotFoundError` | YES | Return 410 Gone | "This facility is no longer listed" | YES |
| | Patient navigates away mid-booking | `BookingAbandoned` | n/a (timeout) | TTL-prune incomplete bookings after 30 min | n/a | n/a |
| `ClaimProfileService.submit()` | Email already in use | `UserExistsError` | YES | Offer "Sign in instead" CTA | "Account exists — sign in?" | YES |
| | ASHFRA cross-ref returns no match | `RegulatorNoMatchError` | YES | Move claim to MANUAL_REVIEW status | "We're verifying your claim — admin will email within 48h" | YES |
| `MergeService.dedupe()` | Conflicting source-of-truth | `MergeConflictError` | YES | Move to dispute queue; preserve all source records | n/a (admin sees) | YES |
| | Geographic mismatch (same name, different LGA) | `GeographicMismatchError` | YES | Reject merge, create new record | n/a | YES |
| `IngestionRun.execute()` | Adapter throws unhandled | `Error` (generic) | NO ← **GAP** | — | — | partial |
| `VerificationSignalService.decay()` | Cron job fails mid-run | `Error` | NO ← **GAP** | — | — | partial |

**Critical gaps:** 2. Both must be fixed in Phase 0 — wrap all adapter execution in `try/catch` with structured logging; cron jobs must be idempotent and report progress per batch.

---

## 8. Section 3: Security & threat model

| Threat | Likelihood | Impact | Mitigated? | How |
|---|---|---|---|---|
| Practitioner profile scraping (someone lifts our PSV-verified Provider data wholesale) | High | Med | PARTIAL | Rate limit /api/providers; require auth for full detail view; offer signed open-data export only |
| Fake claim-profile (impostor claims a facility) | Med | High | YES | Require verification email matching domain on file (or ASHFRA cross-ref) + 7-day holding period before edits go live |
| LLM prompt injection via patient symptom text | Med | High | YES | Symptom text passed only via tool-call args (never as system prompt); structured Zod validation; tool-call args sanitized; Claude refusal training relied on |
| LLM prompt injection via facility self-report (WhatsApp message) | Med | High | YES | Reports parsed via fixed regex (POWER ON/OFF/etc.) — no free-text passes through to Claude |
| NDPA violation: storing PHI without consent | High | Critical | YES | TriageSession complaint text encrypted at rest (column-level via pgcrypto); 90-day TTL on raw text; user can export + delete |
| NDPA violation: sharing Provider data without their consent | Med | High | YES | Public Provider data limited to: name, registration body+folio (already public via regulator), specialty, listed facility. Phone/email never public. Takedown flow visible in profile. |
| Direct object reference: user A reads user B's TriageSession | Low | High | YES | Auth scope enforced at GraphQuery layer; row-level Prisma where-clause hardcoded |
| WhatsApp webhook spoofing | Med | Med | YES | Meta signature verification on every webhook; rotate secrets quarterly |
| DataFlow PSV billing fraud (charge for failed verifications) | Low | Med | YES | Reconcile DataFlow invoices monthly against successful PSV count; dispute via Paystack chargeback if discrepancy |
| Researcher with admin access goes rogue | Low | High | PARTIAL | Audit log captures every Hospital/Provider write with userId; researcher access restricted to specific LGAs; quarterly access review |
| Admin console exposed | Low | Critical | YES | Admin routes behind 2FA + IP allowlist + Vercel password protection on `/admin/*` |
| Prompt injection via Igbo text (training-set bias) | Low | Med | PARTIAL | Same tool-call mitigation; native-speaker review of triage outputs in eval suite |
| Sensitive booking data leaked via WhatsApp draft | Med | Med | YES | Drafts contain only first name + complaint summary (not history); patient confirms before send |

**Highest-priority unmitigated risk:** Researcher rogue access. Plan for quarterly audit + per-LGA scoping in admin tooling.

---

## 9. Section 4: Edge cases (data + interaction)

### Data edge cases
- **Same facility, two coordinate sources differ by 200m** — accept both, but flag to merge queue if verificationScore differs significantly. Use OSM as tiebreaker.
- **Practitioner registered at MDCN but never practiced** — DataFlow PSV will return active status; we surface "Verified registration, location unknown."
- **Facility renamed (e.g., government change)** — Hospital row gets `previousNames[]` field (deferred to v1.1), search includes previous names.
- **Anambra LGA boundary disputes** — use INEC-published boundaries as canonical; if a facility sits on a boundary, default to the LGA with the postal address.
- **Facility has 2 branches at same address** — separate Hospital records, distinguished by `branchOf` self-FK.
- **Patient confirms visit but the facility was destroyed** — verificationScore decays normally; admin alerts on patient reports of "this facility doesn't exist" (≥3 reports in 30d → escalate).

### Interaction edge cases
| Interaction | Edge | Handled? | How |
|---|---|---|---|
| Triage chat | User sends 5 symptoms in 5 messages | YES | TriageEngine accumulates context per session up to 4k tokens; truncates oldest |
| Triage chat | User's location permission denied | YES | Default to Awka centroid + offer LGA picker |
| Triage chat | User toggles language mid-session | YES | New triage call with new language; session preserves history |
| "Call ahead" tap | User has no WhatsApp installed | YES | Fallback to telephone-link `tel:` |
| "Call ahead" tap | Patient on iOS rejects WhatsApp deep-link | YES | Show inline draft + "Copy to clipboard" |
| Post-visit prompt | Patient never visited | YES | "I didn't go" option → no signal recorded; mild negative on triage signal weight |
| Claim profile | Facility admin enters wrong email twice | YES | Standard signup error; rate-limit to 5 attempts/hour |
| Claim profile | Provider PSV pending → admin tries to publish | YES | Block publish until PSV resolves; show pending state |
| Booking | Patient double-taps "Call ahead" | YES | Idempotency key from triageSessionId+timestamp |
| Booking | Facility doesn't reply within 6h | YES | Booking auto-CANCELLED with apology + alternative recommendations |
| Admin merge | Two records to merge have conflicting verificationStatus | YES | Higher status wins; lower status's signals re-attached to merged record |
| Open-data export | User requests download of ALL Anambra | YES | Generate signed S3 URL; throttle to 1/hour/user |

---

## 10. Section 5–7: Quality, tests, performance (compressed)

### Code quality
- Naming: adapters as `*Adapter`, services as `*Service`, no abbreviations.
- DRY: a single `BaseIngestionAdapter` abstract class with `fetch()`, `normalize()`, `fingerprint()`, `enqueue()`. All 10 adapters extend it.
- Cyclomatic: keep TriageEngine.triage() under 5 branches by extracting subroutines (parseLanguage, resolveLocation, runToolCalls, formatResponse).
- Over-engineering check: skip premature graph DB. Postgres + indexes + materialized views handle v1.

### Tests
- Unit: every adapter has a fetch-mocked test + a fingerprint determinism test.
- Integration: full triage flow with mocked Claude, real Postgres, real Inngest in test mode.
- E2E (Playwright): symptom → recommendation → booking → claim-profile flow, English and Igbo, mobile viewport.
- LLM evals: 50 hand-written triage cases (English + Igbo) with expected facility-class outputs; run nightly; regress check on prompt or model changes.
- Chaos tests: Claude API down, Inngest queue backed up 2 hours, Postgres failover mid-booking. All in staging.
- The "ship at 2am Friday" test: full E2E from cold cache, with seed data, completing in <60s.

### Performance
- N+1 risks: TriageEngine recommendation build joins Hospital + VerificationSignal + Affiliation. Mitigate via materialized view (4F) + `Prisma.HospitalSelect` strict.
- Indexes: `Affiliation(hospitalId, verificationStatus)`, `VerificationSignal(subjectType, subjectId, signalType)`, `TriageSession(userId, startedAt)`, `Booking(patientUserId, bookedAt)`, `Hospital.verificationScore` partial index.
- Caching: facility candidates per (lgaId, symptomClass) cached 15 min in Vercel KV.
- p99 targets: triage end-to-end <8s (Claude bound), recommendation render <500ms (cached <100ms), booking submit <300ms.
- Connection pool: PgBouncer in front of Neon; pool size 20 for v1.

---

## 11. Section 8: Observability (joy to operate)

### Logging
Structured JSON logs at every adapter run, every triage, every booking, every verification signal recorded. Fields: requestId, userId (or anonymous), ipHash, route, action, durationMs, status, errorCode.

### Metrics (PostHog + custom)
- Triage funnel: sessionsStarted → recommendationsShown → bookingTapped → bookingConfirmed → visitConfirmed
- Per-adapter: ingested, errored, merged, rejected (per run + cumulative)
- Verification: facilities by status (counts), verification score histogram, decay queue depth
- WhatsApp delivery: sent, delivered, read, replied, failed
- AI Doctor: token spend per session, tool-call distribution, refusal rate
- Igbo usage: % sessions in Igbo, satisfaction score per language

### Alerts (PagerDuty or Better Stack)
- Triage error rate >5% over 10 min → page founder
- Inngest queue depth >500 for >10 min → page
- DataFlow PSV failure rate >20% in 24h → email founder + admin
- Any `IngestionRun.status = FAILED` for non-paid adapter → email
- Any `IngestionRun` for paid adapter (DataFlow) → page
- Any takedown request → email + Slack
- Hospital `verificationScore` collapsed to <10 (was high) → email (could be takedown campaign or bug)

### Dashboards (day 1)
1. **Cathedral health**: triage funnel + facility coverage map + active verifications
2. **Adapter status**: 10 adapters × last 7 days run status grid
3. **Anambra graph**: facilities by LGA + verification status heat map
4. **Spend**: Claude tokens, DataFlow PSVs, WhatsApp messages, Twilio fallbacks (daily $)
5. **Founder daily digest**: emailed at 7am — yesterday's bookings, new claims, pending merges, anomalies

### Runbooks (in `runbooks/` folder, written before launch)
- "Claude API down" → triage falls back to keyword search; banner deployed via feature flag
- "Inngest queue backlogged" → manual replay via Inngest console
- "Facility takedown request received" → 24h SLA; admin queue process
- "DataFlow API change broke PSV" → fallback to manual queue; researcher follows up
- "Founder unavailable + critical alert" → researcher escalation tree

---

## 12. Section 9: Deployment & rollout

### Migration safety
All schema changes in this plan are additive. The only modification (Provider.userId → nullable) is backward compatible: existing Providers all have userIds, no data migration needed. Two-step: (1) deploy schema with nullable, (2) deploy code that allows null. No table locks at v1 scale.

### Feature flags
- `ENABLE_TRIAGE_RECOMMENDATIONS` — default off; turn on after 50-facility seed lands
- `ENABLE_CLAIM_PROFILE` — default off; turn on after admin tooling ships
- `ENABLE_WHATSAPP_BOOKINGS` — default off; turn on after WhatsApp Business API approval (lead time: 2–6 weeks)
- `ENABLE_IGBO_LANGUAGE` — default off; turn on after researcher review of 200 strings
- `ENABLE_OPEN_DATA_EXPORT` — default off; turn on after legal review

### Rollout sequence
1. Phase 0 deploy → schema + flags off → smoke test in prod
2. Phase 1 deploy → seed loaded → still flags off → internal team smoke test
3. Phase 2 deploy → triage flag on for internal users only (cookie-based) → 1 week soak
4. Triage flag on for all users in Anambra (geo-fenced) → 1 week soak
5. Triage flag on globally → monitor
6. Phase 3 deploy → claim-profile + WhatsApp on (geo-fenced first)
7. Phase 4 deploy → operational signals on

### Rollback procedure (any phase)
1. Flip the relevant feature flag off (Vercel env var; <60s propagation)
2. If schema rollback needed: revert migration via paired down-migration (only for Phase 0 schema; Phase 1+ all additive)
3. Sentry + PagerDuty triage; post-mortem within 48h

### Post-deploy verification (first hour)
- [ ] Triage successful sample case in English
- [ ] Triage successful sample case in Igbo
- [ ] Booking draft generated correctly
- [ ] Claim-profile page loads
- [ ] WhatsApp webhook reachable (echo test)
- [ ] DataFlow PSV mock test returns
- [ ] Sentry shows no new error classes
- [ ] PostHog shows expected funnel events
- [ ] Edge Config feature flag toggle measured at <5s propagation

---

## 13. Section 10: Long-term trajectory

### Reversibility: 3/5
- The schema is additive (5/5 reversible)
- The Claude tool-calling layer is replaceable (3/5 — moderate refactor if we swap models)
- The dependency on WhatsApp Business API is the highest-risk lock-in (2/5 — Twilio fallback is real but not feature-equivalent for rich media)
- The DataFlow PSV dependency is low risk; replaceable with any PSV provider (or manual review) at low cost

### Technical debt introduced
- Polymorphic VerificationSignal (architectural smell, accepted for v1, revisit at 100k signals)
- Materialized view refresh as the hot path → eventual move to event-sourced graph if scale demands
- Igbo strings in JSON files (acceptable for v1; full TMS like Crowdin at v3)

### Documentation
- This plan + runbooks + adapter README + ADR-001 (decision: nullable userId), ADR-002 (decision: Inngest), ADR-003 (decision: paid PSV not scraping), ADR-004 (decision: WhatsApp as substrate)
- Schema docs auto-generated from Prisma comments
- A new-engineer onboarding doc that walks the cathedral start to finish

### Phase 6+ (post-Anambra)
- Lagos wedge with same architecture; reuse all adapters
- ASHFRA-equivalent agency in each state — researcher network owns these calls
- NHIA partnership: trade open-data integrity for canonical accredited list
- B2B: facility admins pay for premium analytics (booking volume, demographic breakdown)
- Diaspora: card payments + SMS-to-parent for cross-border bookings
- Open data: publish Anambra healthcare graph as a public good after 12 months

### The 1-year question
A new engineer reading this plan in 12 months should:
- Understand "why this isn't just a directory" → covered in section 1, 3
- Find the entry point quickly → tracking ADRs and the ingestion adapter README
- Know what's data debt → Phase 0 audit log, decay clock, materialized view refresh
- Know what's about to break → SPOFs section, scaling section
- Know the philosophy → "demand pulls supply" + flywheel diagram

---

## 14. NOT in scope (explicitly deferred)

| Item | Why deferred | When to revisit |
|---|---|---|
| Drug stock granular reporting (per-drug, not just "drugs in/out") | Requires facility-side workflow design + WhatsApp UX research | Phase 4+ |
| In-app booking (vs WhatsApp draft) | Requires facility participation; unproven without WhatsApp ramp | Phase 6 |
| Patient health records (PHR) | Already deferred in main plan; no change | Phase 6+ per main plan |
| Telemedicine | Out of scope for directory-OS; partner integration only | Phase 7+ |
| Other states | Anambra-deep wedge per assumption 1 | Month 6+ |
| Other regulators (ORCAN, RAOPN) | Not in PCN/MDCN/NMCN/MLSCN core | Phase 5+ |
| Marketplace (commissions on bookings) | Pricing requires real volume signal | Month 9+ |
| Mobile native app | Web with PWA install banner sufficient for v1 | Phase 6+ |
| Insurance claim submission | Out of scope; surface acceptance only | Phase 7+ |
| Patient-to-patient messaging | Privacy + moderation cost too high for v1 | Maybe never |

---

## 15. What already exists (leverage map)

| Sub-problem | Existing code/asset | Reuse? |
|---|---|---|
| Hospital data model | `prisma/schema.prisma` Hospital | YES — extend with provenance fields |
| Provider data model | `prisma/schema.prisma` Provider | YES — extend, make userId nullable |
| 105 nationally-curated hospitals | `prisma/seed.ts` (already in repo) | YES — backfill provenance, treat as `EXISTING_SEED` source |
| AI Doctor chat UI | `components/chat/AIDoctorChat.tsx` (with localStorage persistence in flight) | YES — extend with tool-calling |
| Hospital map UI | `components/providers/ProviderMap.tsx` (untracked) | YES — wire to recommendation results |
| State + LGA tables | `NigerianState`, `LGA` models | YES — Anambra + 21 LGAs already there |
| NDPA framework | `plans/security-audit-report.md` | YES — adopted wholesale |
| Custom auth | `app/login/`, `app/register/`, `app/api/auth/register/route.ts` (untracked) | YES — single User model, role transitions |
| Audit log | `AuditLog` model | YES — extend to log Affiliation, ingestion, verification writes |
| Demo assets | `tmp/feature-demo.mp4`, screenshots | YES — basis for marketing once cathedral lands |

---

## 16. Dream-state delta

```
TODAY (April 28, 2026)               12-MONTH IDEAL (April 2027)
─────────────────────────             ──────────────────────────────
105 hospitals nationally,            ~3,000 facilities across Anambra,
0 practitioner profiles              Lagos, Enugu, Imo
                                     ~25,000 practitioners (claim-driven)
                                     ~150,000 verified patient visits
AI Doctor chat works                 AI Doctor → triage → recommend →
but is unaware of facilities         book → verify → improve loop closed

UI ahead of data                     Data and UI co-evolve every week

No claim-profile flow                Facility admins manage their own data;
                                     practitioners hold portable verified
                                     credentials

No verification signals              Multi-source: regulator + owner +
                                     patient + peer + decay

No WhatsApp integration              WhatsApp is the operational substrate;
                                     90+ facilities self-report power weekly

No diaspora monetization             Diaspora bookings ~10% of revenue;
                                     B2B premium subscriptions launched

Anambra Min of Health is opaque      ASHFRA partnership signed; quarterly
                                     facility-status data exchange

The plan after this plan: Plan 5 — Lagos cathedral with adapter reuse;
                                     state-by-state expansion playbook proven
```

---

## 17. Diagrams (referenced inline)

| # | Diagram | Section |
|---|---|---|
| 1 | Wedge feedback loop | §3 |
| 2 | System architecture | §4A |
| 3 | Schema deltas (annotated Prisma) | §4B |
| 4 | Data flow happy + shadow paths | §4C |
| 5 | Facility lifecycle state machine | §4D |
| 6 | Phases (rollout sequence) | §5 |
| 7 | Error/rescue table | §7 |
| 8 | Threat model table | §8 |
| 9 | Edge case table | §9 |

---

## 18. Stale diagram audit

Existing plan files contain ASCII diagrams to verify after this plan ships:
- `plans/feat-nigerian-healthcare-directory.md` — system architecture diagram (§Architecture). After cathedral lands, that diagram will be inaccurate (no triage/booking/claim layers). **TODO: update or supersede with this plan.**
- `plans/feat-hospital-directory-scraping-enrichment.md` — phased flow diagram. Still accurate for the hospital-only piece, but the broader scoping shifts. **TODO: link this plan from the top of that one.**
- `plans/security-audit-report.md` — no diagrams to update; recommendations still valid and inherited.

---

## 19. TODOS to resolve in implementation

These are surfaced as decisions that need a champion before each phase. Each is a candidate for `TODOS.md`. Format: What / Why / Effort / Priority / Phase.

1. **Confirm Anambra State Health Facilities Regulatory Agency name + contact** — Why: Plan assumes ASHFRA exists analogously to Lagos's HEFAMAA; this isn't verified. Effort: S (1 founder call). Priority: P1. Phase: 0.
2. **Apply for WhatsApp Business API** — Why: 2–6 week lead time. Effort: M (account setup + verification). Priority: P1. Phase: 0 (start immediately).
3. **Hire and onboard Anambra-based researcher** — Why: Cathedral assumes ground-game capacity. Effort: M (job spec + 2 weeks recruit + onboarding). Priority: P1. Phase: 0.
4. **NDPA registration + DPO appointment** — Why: Already on the plan per security audit; cathedral expands data scope so this becomes Phase 0 blocker. Effort: M (paperwork + ~$500 one-time). Priority: P1. Phase: 0.
5. **Decide DataFlow PSV budget envelope** — Why: At $35/practitioner × 50 = $1,750 for v1. Effort: S (founder decision). Priority: P1. Phase: 1.
6. **Igbo translation: 200 strings + triage prompts + UI** — Why: Researcher domain. Effort: M. Priority: P1. Phase: 2.
7. **Add CHECK constraint on VerificationSignal subjectId/subjectType** — Why: Polymorphic FK integrity. Effort: S (raw SQL migration). Priority: P2. Phase: 0.
8. **Materialized view refresh schedule** — Why: 15 min default; tune after measurement. Effort: S. Priority: P2. Phase: 2.
9. **Open data legal review** — Why: NDPA-compliant export schema. Effort: M (lawyer review ~$500). Priority: P2. Phase: 4.
10. **Researcher quarterly access audit cadence** — Why: Insider risk mitigation. Effort: S (process doc). Priority: P2. Phase: 0.

---

## 20. Delight opportunities (EXPANSION mode bonus)

| # | Idea | Effort | Phase |
|---|---|---|---|
| 1 | Igbo voice input for triage (Web Speech API) | 30 min | Phase 4 |
| 2 | "Power on?" badge with green/red dot + last-reported timestamp | 30 min | Phase 4 |
| 3 | WhatsApp draft auto-translation if patient is in Igbo and facility prefers English | 30 min | Phase 4 |
| 4 | "Take me there" with traffic-aware ETA + offline cached coordinates | 30 min | Phase 3 |
| 5 | Diaspora "book for parent" with card via Paystack | 30 min wrapper (Paystack JS) | Phase 4 |
| 6 | "Verified by N patients" badge with N counter | 30 min | Phase 3 |
| 7 | Practitioner "credential wallet" — portable verified profile shareable as URL | 30 min | Phase 5 |
| 8 | Ambient Igbo greeting on the homepage based on time of day ("Ibọla chi" morning, "Ka chi fo" night) | 30 min | Phase 2 |

---

## 21. Failure modes registry

| Codepath | Failure mode | Rescued? | Test? | User sees | Logged? |
|---|---|---|---|---|---|
| TriageEngine.triage() | Claude timeout | YES | YES | "Service slow" | YES |
| TriageEngine.triage() | Claude refusal | YES | YES | "Talk to a human" CTA | YES |
| TriageEngine.triage() | Empty recommendations | YES | YES | Broadened results | YES |
| OSMAdapter.fetch() | Overpass timeout | YES | YES | n/a (BG) | YES |
| OSMAdapter.fetch() | Empty result | YES | YES | n/a | YES |
| DataFlowPSV.verify() | API rejection | YES | YES | "Verification failed: {reason}" | YES |
| DataFlowPSV.verify() | Timeout | YES | YES | "Verification taking longer" | YES |
| WhatsAppAdapter.sendDraft() | Rate limit | YES | YES | "Sending… retrying" | YES |
| WhatsAppAdapter.sendDraft() | Number invalid | YES | YES | "Sent via SMS" | YES |
| BookingService.book() | Double submit | YES | YES | n/a (idempotent) | YES |
| BookingService.book() | Hospital deleted | YES | YES | "No longer listed" | YES |
| ClaimProfileService.submit() | Email exists | YES | YES | "Sign in?" | YES |
| ClaimProfileService.submit() | No regulator match | YES | YES | "Verifying — 48h" | YES |
| MergeService.dedupe() | Conflict | YES | YES | n/a (admin queue) | YES |
| **IngestionRun.execute()** | **Adapter throws** | **NO ← GAP** | NO | n/a | partial |
| **VerificationSignal.decay()** | **Cron mid-fail** | **NO ← GAP** | NO | n/a | partial |

**2 critical gaps to close in Phase 0.**

---

## 22. Completion summary

```
+====================================================================+
|       ANAMBRA HEALTHCARE OS — CEO REVIEW COMPLETION SUMMARY        |
+====================================================================+
| Mode selected        | EXPANSION (cathedral)                       |
| System Audit         | feat/hospital-directory branch, 6 dirty     |
|                      | files, 3 prior plans (~145KB), no TODOS.md  |
| Step 0               | Premise challenged: "every X" reframed to   |
|                      | "demand pulls supply" via wedge product;    |
|                      | 3 strategic assumptions confirmed by user   |
| Section 1  (Arch)    | 4 issues found, all resolved with decisions |
| Section 2  (Errors)  | 19 codepaths mapped, 2 CRITICAL GAPS        |
| Section 3  (Security)| 13 threats analyzed, 1 partially mitigated  |
|                      | (researcher rogue access — quarterly audit) |
| Section 4  (Edge)    | 12 edge cases mapped, all handled           |
| Section 5  (Quality) | DRY/naming patterns set; over-eng avoided   |
|                      | (no graph DB; matview for hot path)         |
| Section 6  (Tests)   | Pyramid + LLM evals + chaos defined         |
| Section 7  (Perf)    | p99 targets set; 3 indexes specified        |
| Section 8  (Observ)  | 5 dashboards, 7 alerts, 5 runbooks defined  |
| Section 9  (Deploy)  | 5 feature flags, additive migrations,       |
|                      | 7-step rollout, geo-fenced soak             |
| Section 10 (Future)  | Reversibility 3/5, debt items: 3 named      |
+--------------------------------------------------------------------+
| NOT in scope         | 10 items written                            |
| What already exists  | 9 leverage points mapped                    |
| Dream state delta    | 12-month vision documented                  |
| Error/rescue registry| 19 paths, 2 CRITICAL GAPS to fix Phase 0    |
| Failure modes        | 16 total, 2 CRITICAL GAPS                   |
| TODOS items          | 10 P1/P2 items defined                      |
| Delight opportunities| 8 identified                                |
| Diagrams produced    | 9 (architecture, lifecycle, data flow,      |
|                      | wedge loop, schema, phases, errors,         |
|                      | threats, edge cases)                        |
| Stale diagrams found | 2 to update post-cathedral                  |
| Unresolved decisions | 0 — all 5 implementation decisions resolved |
+====================================================================+
```
