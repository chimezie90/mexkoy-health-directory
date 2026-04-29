# TODOS

Tracking work surfaced by the cathedral plan (`plans/feat-anambra-data-sourcing.md`)
that needs a champion before its phase ships. Format: What / Why / Effort / Priority / Phase.

## Phase 0 (foundations)

- [ ] **Confirm Anambra State Health Facilities Regulatory Agency** — Plan assumes ASHFRA exists analogously to Lagos's HEFAMAA; not verified. Founder call. **Effort:** S. **Priority:** P1.
- [ ] **WhatsApp Business API application** — 2–6 week lead time; start now regardless of phase order. **Effort:** M. **Priority:** P1.
- [ ] **Hire and onboard Anambra-based researcher** — Cathedral assumes ground-game capacity (~$300/mo). **Effort:** M. **Priority:** P1.
- [ ] **NDPA registration + DPO appointment** — Already on the security audit; cathedral expands data scope so this is now a Phase 0 blocker. **Effort:** M (~$500 one-time). **Priority:** P1.
- [ ] **Fix `IngestionRun.execute()` unhandled-error gap** — Critical gap from plan §7. Wrap adapter execution in try/catch with structured logging. **Effort:** S. **Priority:** P1.
- [ ] **Fix `VerificationSignalService.decay()` cron mid-fail gap** — Critical gap from plan §7. Make idempotent + report progress per batch. **Effort:** S. **Priority:** P1.
- [ ] **Add CHECK constraint on `VerificationSignal(subjectType, subjectId)`** — Polymorphic FK integrity guard. Raw SQL migration. **Effort:** S. **Priority:** P2.
- [ ] **Researcher quarterly access audit cadence** — Insider risk mitigation per plan §8 threat table. Process doc. **Effort:** S. **Priority:** P2.
- [ ] **Baseline Prisma migrations** — Project currently uses `db push` only; no migrations dir. Baseline before any production deploy. **Effort:** M. **Priority:** P2.
- [ ] **Inngest setup** — Required for async ingestion adapters in Phase 1+. **Effort:** M. **Priority:** P2.
- [ ] **Feature flag infrastructure (Vercel Edge Config)** — `ENABLE_TRIAGE_RECOMMENDATIONS`, `ENABLE_CLAIM_PROFILE`, `ENABLE_WHATSAPP_BOOKINGS`, `ENABLE_IGBO_LANGUAGE`, `ENABLE_OPEN_DATA_EXPORT`. **Effort:** S. **Priority:** P2.

## Phase 1 (Anambra seed)

- [ ] **Decide DataFlow PSV budget envelope** — $35/practitioner × ~50 = $1,750 for v1. Founder decision. **Effort:** S. **Priority:** P1.
- [ ] **ManualCurationAdapter** — first 50 Anambra facilities. **Effort:** L (mostly data entry by founder + researcher). **Priority:** P1.
- [ ] **OSMAdapter** — Overpass API for Anambra polygon. **Effort:** M. **Priority:** P1.
- [ ] **Backfill provenance on existing 105 hospitals** — set `primarySource = EXISTING_SEED`. **Effort:** S. **Priority:** P2.

## Phase 2 (triage + recommendation wedge)

- [ ] **Igbo translation: 200 strings + triage prompts + UI** — Researcher domain. **Effort:** M. **Priority:** P1.
- [ ] **Claude tool-calling architecture** — `searchFacilities`, `getFacilityStatus`, `getInsuranceAcceptance`, `bookViaWhatsApp` per plan Decision C. **Effort:** L. **Priority:** P1.
- [ ] **Materialized view `hospital_recommendation_view`** — refresh schedule starts at 15 min, tune after measurement. **Effort:** M. **Priority:** P2.
- [ ] **TriageEngine fallback to keyword search** — when Claude is down. **Effort:** M. **Priority:** P2.

## Phase 3 (booking + claim-profile)

- [ ] **DataFlowPSVAdapter** — paid practitioner verification. **Effort:** L. **Priority:** P1.
- [ ] **Claim-profile flow (facility)** — verification email + ASHFRA cross-ref + 7-day holding period. **Effort:** L. **Priority:** P1.
- [ ] **Claim-profile flow (practitioner)** — signup + DataFlow PSV trigger. **Effort:** L. **Priority:** P1.
- [ ] **WhatsApp draft generation for bookings** — `bookViaWhatsApp` tool implementation. **Effort:** M. **Priority:** P1.
- [ ] **24h post-visit notification → review prompt** — verification signal capture. **Effort:** M. **Priority:** P1.
- [ ] **Twilio SMS fallback** — when WhatsApp number invalid. **Effort:** S. **Priority:** P2.

## Phase 4 (operational signals + delight)

- [ ] **WhatsApp inbound webhook** — POWER ON/OFF, DRUG IN/OUT regex parser. **Effort:** M. **Priority:** P1.
- [ ] **Power status badge in recommendations** — Delight #2. **Effort:** S. **Priority:** P2.
- [ ] **Diaspora "book for parent" + Paystack** — Delight #5. **Effort:** M. **Priority:** P2.
- [ ] **"Verified by N patients" badge** — Delight #6. **Effort:** S. **Priority:** P2.
- [ ] **Open-data export legal review** — NDPA-compliant export schema. **Effort:** M (~$500 lawyer). **Priority:** P2.

## Phase 5 (national hardening prep)

- [ ] **Generalize seed pipeline to multi-state** — next states: Lagos, Enugu, Imo. **Effort:** L. **Priority:** P2.
- [ ] **Researcher network in adjacent states** — handoff Anambra to local researcher; founder takes Lagos. **Effort:** L. **Priority:** P2.
- [ ] **Practitioner credential wallet (portable verified profile)** — Delight #7. **Effort:** L. **Priority:** P3.

## Schema debt (revisit when warranted)

- [ ] **Deprecate `Hospital.dataSource` + `Hospital.lastEnriched`** — superseded by typed `primarySource` + `fetchedAt`. Migrate on next big schema pass. **Effort:** S. **Priority:** P3.
- [ ] **Polymorphic VerificationSignal** — accepted smell; revisit at 100k signals. **Effort:** L. **Priority:** P3.
- [ ] **Provider.userId nullable narrowing** — Phase 3 will introduce a Prisma extension `provider.claimed` for auto-filtering, replacing the inline `userId: { not: null }` filters. **Effort:** S. **Priority:** P3.
- [ ] **Archive `VerificationSignal` rows older than 1 year to cold storage** — keeps hot table small. **Effort:** M. **Priority:** P3 (revisit at 100k+ rows).
