# Security Audit Report: Mexkoy Health Directory Platform

**Audit Date:** January 20, 2026
**Auditor:** Application Security Specialist
**Classification:** CONFIDENTIAL
**Risk Level:** HIGH (Healthcare + PII Data)

---

## Executive Summary

This security audit evaluates the planned Nigerian Healthcare Provider Directory Platform against critical security requirements for handling Protected Health Information (PHI) and compliance with the Nigeria Data Protection Act (NDPA) 2023.

### Overall Risk Assessment

| Category | Current Plan Status | Risk Level | Priority |
|----------|-------------------|------------|----------|
| Authentication | Partially Addressed | HIGH | P0 |
| Data Encryption | NOT ADDRESSED | CRITICAL | P0 |
| NDPA Compliance | Partially Addressed | CRITICAL | P0 |
| Input Validation | NOT ADDRESSED | HIGH | P0 |
| API Security | NOT ADDRESSED | HIGH | P1 |
| File Upload Security | Partially Addressed | HIGH | P1 |
| Session Management | NOT ADDRESSED | HIGH | P1 |
| Access Control (RBAC) | Partially Addressed | MEDIUM | P1 |
| Audit Logging | Partially Mentioned | HIGH | P1 |
| AI Doctor Safety | Partially Addressed | HIGH | P1 |

### Critical Findings Summary

1. **No encryption strategy defined** for medical records at rest
2. **No field-level encryption** for sensitive health data (allergies, conditions, blood type)
3. **Missing NDPA compliance infrastructure** (DPO, consent management, breach notification)
4. **No rate limiting or API security** defined
5. **Insufficient AI Doctor guardrails** against medical misinformation
6. **No virus scanning integration** for medical document uploads
7. **Missing audit logging schema** for PHI access

---

## Detailed Findings & Recommendations

---

## 1. Authentication Security (NextAuth v5)

### Current Plan Analysis

The plan mentions "Implement Auth.js (NextAuth v5) with credentials" but lacks security specifications.

### CRITICAL VULNERABILITIES IDENTIFIED

#### 1.1 Credentials Provider Risks

**Finding:** Using credentials provider without additional security layers is dangerous for healthcare applications.

**Risk:** Credential-based attacks account for 38% of breaches with 292-day average detection time.

**Recommendation:**

```typescript
// /lib/auth.ts - REQUIRED SECURITY CONFIGURATION
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

// Rate limiting for login attempts
const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(5, "15 m"), // 5 attempts per 15 minutes
  analytics: true,
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),

  // CRITICAL: Use database sessions for healthcare (allows revocation)
  session: {
    strategy: "database",
    maxAge: 30 * 60, // 30 minutes for healthcare (strict)
    updateAge: 5 * 60, // Update every 5 minutes
  },

  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        mfaCode: { label: "MFA Code", type: "text" }, // REQUIRED for healthcare
      },
      async authorize(credentials, request) {
        const ip = request.headers.get("x-forwarded-for") ?? "unknown";

        // Rate limiting check
        const { success, remaining } = await ratelimit.limit(ip);
        if (!success) {
          throw new Error("Too many login attempts. Please try again later.");
        }

        // Validate inputs
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email.toLowerCase() },
          include: { mfaSettings: true }
        });

        if (!user || !user.password) {
          // Use constant-time comparison to prevent timing attacks
          await bcrypt.compare(credentials.password, "$2a$10$invalid");
          return null;
        }

        const isValid = await bcrypt.compare(credentials.password, user.password);
        if (!isValid) {
          // Log failed attempt for security monitoring
          await prisma.securityLog.create({
            data: {
              eventType: "FAILED_LOGIN",
              userId: user.id,
              ipAddress: ip,
              userAgent: request.headers.get("user-agent") ?? "unknown",
            }
          });
          return null;
        }

        // CRITICAL: Verify MFA for healthcare applications
        if (user.mfaSettings?.enabled) {
          const mfaValid = await verifyMfaCode(user.id, credentials.mfaCode);
          if (!mfaValid) {
            throw new Error("Invalid MFA code");
          }
        }

        // Log successful login
        await prisma.securityLog.create({
          data: {
            eventType: "SUCCESSFUL_LOGIN",
            userId: user.id,
            ipAddress: ip,
            userAgent: request.headers.get("user-agent") ?? "unknown",
          }
        });

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        };
      },
    }),
  ],

  callbacks: {
    async session({ session, user }) {
      session.user.id = user.id;
      session.user.role = user.role;
      return session;
    },
  },

  // Security headers
  cookies: {
    sessionToken: {
      name: "__Secure-next-auth.session-token",
      options: {
        httpOnly: true,
        sameSite: "strict",
        path: "/",
        secure: true, // HTTPS only
      },
    },
  },

  pages: {
    signIn: "/login",
    error: "/auth/error",
  },
});
```

#### 1.2 Missing Multi-Factor Authentication (MFA)

**Finding:** MFA is NOT mentioned in the plan but is MANDATORY for healthcare applications handling PHI.

**Impact:** Without MFA, a single compromised password exposes all patient medical records.

**Recommendation:** Add MFA schema and implementation.

```prisma
// Add to schema.prisma
model MfaSettings {
  id            String   @id @default(cuid())
  userId        String   @unique
  user          User     @relation(fields: [userId], references: [id])
  enabled       Boolean  @default(false)
  secret        String   // Encrypted TOTP secret
  backupCodes   String[] // Encrypted backup codes
  lastUsed      DateTime?
  createdAt     DateTime @default(now())
}

model SecurityLog {
  id          String   @id @default(cuid())
  eventType   String   // FAILED_LOGIN, SUCCESSFUL_LOGIN, PHI_ACCESS, etc.
  userId      String?
  ipAddress   String
  userAgent   String
  resourceId  String?  // ID of accessed resource
  resourceType String? // e.g., "MedicalRecord", "Patient"
  metadata    Json?    // Additional context
  createdAt   DateTime @default(now())

  @@index([userId, createdAt])
  @@index([eventType, createdAt])
}
```

#### 1.3 Password Policy Requirements

**Finding:** No password policy defined in the plan.

**Recommendation:** Implement NIST 800-63B compliant password policy.

```typescript
// /lib/validation/password.ts
import zxcvbn from "zxcvbn";

export const passwordPolicy = {
  minLength: 12,
  requireUppercase: true,
  requireLowercase: true,
  requireNumber: true,
  requireSpecial: true,
  minStrengthScore: 3, // zxcvbn score 0-4

  commonPasswords: new Set([
    // Load common password list
  ]),

  validate(password: string, userInputs: string[] = []): ValidationResult {
    const errors: string[] = [];

    if (password.length < this.minLength) {
      errors.push(`Password must be at least ${this.minLength} characters`);
    }

    if (this.requireUppercase && !/[A-Z]/.test(password)) {
      errors.push("Password must contain an uppercase letter");
    }

    if (this.requireLowercase && !/[a-z]/.test(password)) {
      errors.push("Password must contain a lowercase letter");
    }

    if (this.requireNumber && !/\d/.test(password)) {
      errors.push("Password must contain a number");
    }

    if (this.requireSpecial && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push("Password must contain a special character");
    }

    // Check password strength with user context
    const strength = zxcvbn(password, userInputs);
    if (strength.score < this.minStrengthScore) {
      errors.push("Password is too weak. " + strength.feedback.warning);
    }

    if (this.commonPasswords.has(password.toLowerCase())) {
      errors.push("This password is too common");
    }

    return {
      isValid: errors.length === 0,
      errors,
      strength: strength.score,
    };
  }
};
```

---

## 2. Medical Data Encryption

### Current Plan Analysis

The plan mentions "NDPA-compliant data handling" but provides NO encryption specifications.

### CRITICAL VULNERABILITIES IDENTIFIED

#### 2.1 No Encryption at Rest

**Finding:** Medical records stored in plaintext in PostgreSQL.

**Impact:** Database breach exposes all patient health data including allergies, conditions, blood type.

**NDPA Requirement:** Organizations must implement appropriate technical measures proportionate to data sensitivity.

**Recommendation:** Implement field-level encryption for sensitive health data.

```typescript
// /lib/encryption/index.ts
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "crypto";

const ALGORITHM = "aes-256-gcm";
const KEY_LENGTH = 32;
const IV_LENGTH = 16;
const TAG_LENGTH = 16;

// CRITICAL: Store this in a secure key management service (AWS KMS, HashiCorp Vault)
// NEVER store encryption keys in environment variables for production healthcare apps
const MASTER_KEY = process.env.ENCRYPTION_MASTER_KEY!;

export class HealthDataEncryption {
  private key: Buffer;

  constructor() {
    // Derive key from master key using scrypt
    this.key = scryptSync(MASTER_KEY, "mexkoy-health-salt", KEY_LENGTH);
  }

  encrypt(plaintext: string): string {
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(ALGORITHM, this.key, iv);

    let encrypted = cipher.update(plaintext, "utf8", "hex");
    encrypted += cipher.final("hex");

    const authTag = cipher.getAuthTag();

    // Format: iv:authTag:ciphertext
    return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted}`;
  }

  decrypt(encryptedData: string): string {
    const [ivHex, authTagHex, ciphertext] = encryptedData.split(":");

    const iv = Buffer.from(ivHex, "hex");
    const authTag = Buffer.from(authTagHex, "hex");

    const decipher = createDecipheriv(ALGORITHM, this.key, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(ciphertext, "hex", "utf8");
    decrypted += decipher.final("utf8");

    return decrypted;
  }
}

// Fields that MUST be encrypted
export const ENCRYPTED_FIELDS = {
  Patient: ["allergies", "conditions", "bloodType"],
  MedicalRecord: ["description", "fileUrl"],
  TriageSession: ["messages"],
};
```

#### 2.2 Prisma Middleware for Automatic Encryption

```typescript
// /lib/db.ts
import { PrismaClient } from "@prisma/client";
import { HealthDataEncryption, ENCRYPTED_FIELDS } from "./encryption";

const encryption = new HealthDataEncryption();

const prisma = new PrismaClient().$extends({
  query: {
    patient: {
      async create({ args, query }) {
        // Encrypt sensitive fields before storage
        if (args.data.allergies) {
          args.data.allergies = args.data.allergies.map(a => encryption.encrypt(a));
        }
        if (args.data.conditions) {
          args.data.conditions = args.data.conditions.map(c => encryption.encrypt(c));
        }
        if (args.data.bloodType) {
          args.data.bloodType = encryption.encrypt(args.data.bloodType);
        }
        return query(args);
      },

      async findUnique({ args, query }) {
        const result = await query(args);
        if (result) {
          // Decrypt on read
          if (result.allergies) {
            result.allergies = result.allergies.map(a => encryption.decrypt(a));
          }
          if (result.conditions) {
            result.conditions = result.conditions.map(c => encryption.decrypt(c));
          }
          if (result.bloodType) {
            result.bloodType = encryption.decrypt(result.bloodType);
          }
        }
        return result;
      },
      // Implement for all read/update operations
    },
  },
});

export { prisma };
```

#### 2.3 Database-Level Encryption

**Recommendation:** Use PostgreSQL with Transparent Data Encryption (TDE) or encrypted storage.

```sql
-- For Neon/Supabase, ensure these are enabled:
-- 1. Connection encryption (SSL/TLS required)
-- 2. Storage encryption at rest
-- 3. Encrypted backups

-- Create encrypted columns for highly sensitive data
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Example for additional layer of DB-level encryption
ALTER TABLE "Patient"
  ALTER COLUMN "bloodType" TYPE bytea
  USING pgp_sym_encrypt("bloodType", current_setting('app.encryption_key'));
```

---

## 3. NDPA Compliance Requirements

### Current Plan Analysis

The plan mentions "NDPA-compliant data handling" and "record sharing (NDPA compliant)" but lacks specific implementation.

### CRITICAL GAPS IDENTIFIED

#### 3.1 Missing Data Protection Officer (DPO)

**NDPA Requirement:** Data controllers of major importance SHALL designate a Data Protection Officer with expert knowledge of data protection law.

**Recommendation:** Add DPO role and contact information.

```prisma
// Add to schema.prisma
model DataProtectionOfficer {
  id          String   @id @default(cuid())
  name        String
  email       String   @unique
  phone       String
  isActive    Boolean  @default(true)
  appointedAt DateTime @default(now())
}

model DataProcessingActivity {
  id                    String   @id @default(cuid())
  activityName          String
  purposeOfProcessing   String
  categoriesOfData      String[]
  categoriesOfSubjects  String[]
  recipients            String[]
  retentionPeriod       String
  securityMeasures      String[]
  legalBasis            String
  createdAt             DateTime @default(now())
  updatedAt             DateTime @updatedAt
}
```

#### 3.2 Missing Consent Management

**NDPA Requirement:** Data must be processed in a fair, lawful, transparent manner with explicit consent for sensitive health data.

**Recommendation:** Implement granular consent management.

```prisma
// Add to schema.prisma
model Consent {
  id          String      @id @default(cuid())
  userId      String
  user        User        @relation(fields: [userId], references: [id])

  purpose     ConsentPurpose
  granted     Boolean     @default(false)
  grantedAt   DateTime?
  revokedAt   DateTime?
  expiresAt   DateTime?

  // NDPA requires proof of consent
  ipAddress   String?
  userAgent   String?

  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt

  @@unique([userId, purpose])
  @@index([userId])
}

enum ConsentPurpose {
  ESSENTIAL_SERVICES      // Required for platform operation
  MEDICAL_RECORDS_STORAGE // Store medical records
  AI_TRIAGE_PROCESSING    // Process health data with AI
  PROVIDER_SHARING        // Share data with healthcare providers
  ANALYTICS               // Anonymous analytics
  MARKETING               // Marketing communications
  THIRD_PARTY_SHARING     // Share with third parties
}
```

```typescript
// /lib/consent/consent-service.ts
export class ConsentService {
  async requireConsent(
    userId: string,
    purpose: ConsentPurpose,
    request: Request
  ): Promise<boolean> {
    const existingConsent = await prisma.consent.findUnique({
      where: { userId_purpose: { userId, purpose } }
    });

    if (existingConsent?.granted && !this.isExpired(existingConsent)) {
      return true;
    }

    // Consent not granted - must be obtained before processing
    return false;
  }

  async recordConsent(
    userId: string,
    purpose: ConsentPurpose,
    granted: boolean,
    request: Request
  ): Promise<Consent> {
    return prisma.consent.upsert({
      where: { userId_purpose: { userId, purpose } },
      update: {
        granted,
        grantedAt: granted ? new Date() : null,
        revokedAt: !granted ? new Date() : null,
        ipAddress: request.headers.get("x-forwarded-for"),
        userAgent: request.headers.get("user-agent"),
      },
      create: {
        userId,
        purpose,
        granted,
        grantedAt: granted ? new Date() : null,
        ipAddress: request.headers.get("x-forwarded-for"),
        userAgent: request.headers.get("user-agent"),
      }
    });
  }

  async getConsentStatus(userId: string): Promise<ConsentStatus[]> {
    return prisma.consent.findMany({
      where: { userId },
      select: {
        purpose: true,
        granted: true,
        grantedAt: true,
        expiresAt: true,
      }
    });
  }

  private isExpired(consent: Consent): boolean {
    if (!consent.expiresAt) return false;
    return new Date() > consent.expiresAt;
  }
}
```

#### 3.3 Missing Breach Notification System

**NDPA Requirement:** Notify NDPC within 72 hours of breach. Notify affected individuals immediately if high risk.

**Recommendation:** Implement breach detection and notification workflow.

```prisma
// Add to schema.prisma
model DataBreach {
  id                    String   @id @default(cuid())

  // Breach details
  discoveredAt          DateTime
  occurredAt            DateTime?
  description           String
  categoriesAffected    String[] // Types of data
  recordsAffected       Int

  // Risk assessment
  riskLevel             BreachRiskLevel
  likelyConsequences    String[]

  // Notification tracking
  ndpcNotifiedAt        DateTime?
  ndpcReferenceNumber   String?
  usersNotifiedAt       DateTime?

  // Remediation
  containmentMeasures   String[]
  remediationSteps      String[]
  preventionMeasures    String[]

  status                BreachStatus @default(INVESTIGATING)

  createdAt             DateTime @default(now())
  updatedAt             DateTime @updatedAt
}

enum BreachRiskLevel {
  LOW
  MEDIUM
  HIGH
  CRITICAL
}

enum BreachStatus {
  INVESTIGATING
  CONTAINED
  NDPC_NOTIFIED
  USERS_NOTIFIED
  REMEDIATED
  CLOSED
}
```

```typescript
// /lib/security/breach-notification.ts
export class BreachNotificationService {
  private readonly NDPC_NOTIFICATION_DEADLINE_HOURS = 72;

  async reportBreach(breach: CreateBreachInput): Promise<DataBreach> {
    const record = await prisma.dataBreach.create({
      data: {
        ...breach,
        discoveredAt: new Date(),
      }
    });

    // Immediately alert security team
    await this.alertSecurityTeam(record);

    // Schedule NDPC notification if required
    if (breach.riskLevel === "HIGH" || breach.riskLevel === "CRITICAL") {
      await this.scheduleNDPCNotification(record);
    }

    return record;
  }

  private async scheduleNDPCNotification(breach: DataBreach): Promise<void> {
    // Implement automated reminder before 72-hour deadline
    const deadline = new Date(breach.discoveredAt);
    deadline.setHours(deadline.getHours() + this.NDPC_NOTIFICATION_DEADLINE_HOURS);

    // Queue notification job
    await notificationQueue.add("ndpc-breach-notification", {
      breachId: breach.id,
      deadline: deadline.toISOString(),
    });
  }

  async notifyAffectedUsers(breachId: string): Promise<void> {
    const breach = await prisma.dataBreach.findUnique({
      where: { id: breachId }
    });

    if (!breach) throw new Error("Breach not found");

    // Get affected users based on breach scope
    const affectedUsers = await this.getAffectedUsers(breach);

    for (const user of affectedUsers) {
      await this.sendBreachNotification(user, breach);
    }

    await prisma.dataBreach.update({
      where: { id: breachId },
      data: { usersNotifiedAt: new Date() }
    });
  }
}
```

#### 3.4 Missing Data Subject Rights

**NDPA Requirement:** Patients have right to access, rectify, erase, and port their data.

**Recommendation:** Add data subject rights endpoints.

```typescript
// /app/api/data-rights/route.ts
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

// Right to Access (NDPA Section 34)
export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Compile all user data
  const userData = await compileUserData(session.user.id);

  // Log data access request
  await prisma.securityLog.create({
    data: {
      eventType: "DATA_ACCESS_REQUEST",
      userId: session.user.id,
      ipAddress: request.headers.get("x-forwarded-for") ?? "unknown",
      userAgent: request.headers.get("user-agent") ?? "unknown",
    }
  });

  return Response.json(userData);
}

// Right to Erasure (NDPA Section 37)
export async function DELETE(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Create erasure request (may require verification)
  const erasureRequest = await prisma.dataErasureRequest.create({
    data: {
      userId: session.user.id,
      status: "PENDING_VERIFICATION",
      requestedAt: new Date(),
    }
  });

  // Healthcare data may have legal retention requirements
  // Must verify before deletion

  return Response.json({
    message: "Erasure request received. You will be contacted to verify your identity.",
    requestId: erasureRequest.id,
  });
}

// Right to Data Portability (NDPA Section 38)
export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { format } = await request.json();

  // Generate portable data export
  const exportJob = await prisma.dataExportJob.create({
    data: {
      userId: session.user.id,
      format: format || "JSON",
      status: "PROCESSING",
    }
  });

  // Queue export job
  await exportQueue.add("generate-export", {
    jobId: exportJob.id,
    userId: session.user.id,
    format,
  });

  return Response.json({
    message: "Export request received. You will receive a download link via email.",
    jobId: exportJob.id,
  });
}
```

#### 3.5 Data Localization Requirements

**NDPA Consideration:** Cross-border data transfers require adequate protection.

**Recommendation:** Host data within Nigeria or ensure adequate protections.

```typescript
// /lib/config/data-localization.ts
export const dataLocalizationConfig = {
  // Primary database must be in Nigeria
  primaryRegion: "ng-lagos-1", // Nigerian data center

  // Backup locations (must have adequate protection agreements)
  backupRegions: ["ng-lagos-1"], // Keep backups in Nigeria

  // Services that process health data must be NDPA compliant
  approvedProcessors: [
    "neon-ng", // Nigerian region
    "supabase-ng", // Nigerian region
    "vercel-ng", // Edge functions in Nigeria
  ],

  // AI processing considerations
  aiProcessing: {
    // Claude API processes data outside Nigeria
    // Requires: explicit consent + data processing agreement
    requiresConsent: true,
    minimizeData: true, // Don't send full medical history
    anonymizeWhenPossible: true,
  }
};
```

---

## 4. Input Validation and Sanitization

### Current Plan Analysis

The plan mentions "field-specific validation" for crowdsource updates but NO general input validation strategy.

### CRITICAL VULNERABILITIES IDENTIFIED

#### 4.1 No Input Validation Schema

**Finding:** No mention of Zod, Yup, or any validation library.

**Risk:** SQL Injection, XSS, Command Injection vulnerabilities.

**Recommendation:** Implement comprehensive validation with Zod.

```typescript
// /lib/validation/schemas.ts
import { z } from "zod";

// Sanitization utilities
const sanitizeHtml = (input: string): string => {
  return input
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .replace(/\//g, "&#x2F;");
};

// User schemas
export const userRegistrationSchema = z.object({
  email: z.string()
    .email("Invalid email address")
    .max(255)
    .transform(v => v.toLowerCase().trim()),

  password: z.string()
    .min(12, "Password must be at least 12 characters")
    .max(128)
    .refine(
      (password) => /[A-Z]/.test(password) && /[a-z]/.test(password) &&
                    /\d/.test(password) && /[!@#$%^&*(),.?":{}|<>]/.test(password),
      "Password must contain uppercase, lowercase, number, and special character"
    ),

  name: z.string()
    .min(2)
    .max(100)
    .transform(sanitizeHtml),

  phone: z.string()
    .regex(/^(\+234|0)[789]\d{9}$/, "Invalid Nigerian phone number")
    .optional(),

  role: z.enum(["PATIENT", "PROVIDER"]).default("PATIENT"),
});

// Medical record schemas - EXTRA STRICT
export const medicalRecordSchema = z.object({
  type: z.enum(["LAB_RESULT", "PRESCRIPTION", "DIAGNOSIS", "IMAGING", "VACCINATION", "OTHER"]),

  title: z.string()
    .min(3)
    .max(200)
    .transform(sanitizeHtml),

  description: z.string()
    .max(5000)
    .transform(sanitizeHtml)
    .optional(),

  recordDate: z.string()
    .datetime()
    .refine(
      (date) => new Date(date) <= new Date(),
      "Record date cannot be in the future"
    ),
});

// Review schemas - Prevent XSS in user-generated content
export const reviewSchema = z.object({
  rating: z.number()
    .int()
    .min(1, "Rating must be at least 1")
    .max(5, "Rating cannot exceed 5"),

  title: z.string()
    .max(200)
    .transform(sanitizeHtml)
    .optional(),

  comment: z.string()
    .max(2000)
    .transform(sanitizeHtml)
    .optional(),

  providerId: z.string().cuid(),
});

// Provider search - Prevent NoSQL/SQL injection
export const providerSearchSchema = z.object({
  query: z.string()
    .max(100)
    .transform(v => v.replace(/[^\w\s-]/g, "")) // Remove special characters
    .optional(),

  specialty: z.string()
    .max(50)
    .transform(v => v.replace(/[^\w\s-]/g, ""))
    .optional(),

  state: z.string()
    .max(50)
    .optional(),

  lga: z.string()
    .max(100)
    .optional(),

  page: z.coerce.number()
    .int()
    .min(1)
    .max(1000)
    .default(1),

  limit: z.coerce.number()
    .int()
    .min(1)
    .max(50)
    .default(20),
});

// AI Doctor - Sanitize health queries
export const triageMessageSchema = z.object({
  message: z.string()
    .min(1)
    .max(2000)
    .transform(sanitizeHtml),

  sessionId: z.string().cuid().optional(),
});
```

#### 4.2 Server Action Validation Wrapper

```typescript
// /lib/validation/validate-action.ts
import { z } from "zod";

export function validateAction<T extends z.ZodSchema>(
  schema: T,
  action: (data: z.infer<T>) => Promise<any>
) {
  return async (formData: FormData | Record<string, unknown>) => {
    let rawData: Record<string, unknown>;

    if (formData instanceof FormData) {
      rawData = Object.fromEntries(formData.entries());
    } else {
      rawData = formData;
    }

    const result = schema.safeParse(rawData);

    if (!result.success) {
      return {
        success: false,
        errors: result.error.flatten().fieldErrors,
      };
    }

    return action(result.data);
  };
}

// Usage example
export const createReview = validateAction(reviewSchema, async (data) => {
  // Data is validated and sanitized
  return prisma.review.create({ data });
});
```

---

## 5. API Security

### Current Plan Analysis

The plan defines API routes but NO security measures (rate limiting, CORS, etc.).

### CRITICAL VULNERABILITIES IDENTIFIED

#### 5.1 No Rate Limiting

**Finding:** No rate limiting on any API endpoints.

**Risk:** DDoS attacks, brute force attacks, API abuse.

**Recommendation:** Implement tiered rate limiting.

```typescript
// /lib/security/rate-limiter.ts
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const redis = Redis.fromEnv();

// Tiered rate limiting based on endpoint sensitivity
export const rateLimiters = {
  // Authentication - Very strict
  auth: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(5, "15 m"),
    analytics: true,
    prefix: "ratelimit:auth",
  }),

  // Medical records - Strict (PHI access)
  medicalRecords: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(30, "1 m"),
    analytics: true,
    prefix: "ratelimit:medical",
  }),

  // AI Doctor - Moderate (expensive API calls)
  aiDoctor: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(10, "1 m"),
    analytics: true,
    prefix: "ratelimit:ai",
  }),

  // Provider search - Lenient
  search: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(100, "1 m"),
    analytics: true,
    prefix: "ratelimit:search",
  }),

  // Reviews - Moderate
  reviews: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(20, "1 h"),
    analytics: true,
    prefix: "ratelimit:reviews",
  }),

  // General API - Default
  default: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(60, "1 m"),
    analytics: true,
    prefix: "ratelimit:default",
  }),
};

// Rate limiting middleware
export async function rateLimit(
  request: Request,
  limiterType: keyof typeof rateLimiters = "default"
): Promise<{ success: boolean; limit: number; remaining: number; reset: number }> {
  const ip = request.headers.get("x-forwarded-for") ??
             request.headers.get("x-real-ip") ??
             "unknown";

  const limiter = rateLimiters[limiterType];
  const { success, limit, remaining, reset } = await limiter.limit(ip);

  return { success, limit, remaining, reset };
}
```

#### 5.2 Missing CORS Configuration

```typescript
// /middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const ALLOWED_ORIGINS = [
  "https://mexkoy.health", // Production
  "https://www.mexkoy.health",
];

if (process.env.NODE_ENV === "development") {
  ALLOWED_ORIGINS.push("http://localhost:3000");
}

export function middleware(request: NextRequest) {
  const origin = request.headers.get("origin");
  const response = NextResponse.next();

  // CORS headers
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    response.headers.set("Access-Control-Allow-Origin", origin);
  }

  response.headers.set(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, DELETE, OPTIONS"
  );
  response.headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, X-CSRF-Token"
  );
  response.headers.set("Access-Control-Allow-Credentials", "true");
  response.headers.set("Access-Control-Max-Age", "86400");

  // Handle preflight
  if (request.method === "OPTIONS") {
    return new NextResponse(null, { status: 204, headers: response.headers });
  }

  return response;
}
```

#### 5.3 Missing Security Headers

```typescript
// /next.config.ts
const securityHeaders = [
  {
    key: "X-DNS-Prefetch-Control",
    value: "on",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "X-Frame-Options",
    value: "SAMEORIGIN",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "X-XSS-Protection",
    value: "1; mode=block",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(self), interest-cohort=()",
  },
  {
    key: "Content-Security-Policy",
    value: `
      default-src 'self';
      script-src 'self' 'unsafe-inline' 'unsafe-eval';
      style-src 'self' 'unsafe-inline';
      img-src 'self' data: https:;
      font-src 'self';
      connect-src 'self' https://api.anthropic.com https://uploadthing.com;
      frame-ancestors 'none';
      base-uri 'self';
      form-action 'self';
    `.replace(/\n/g, ""),
  },
];

const nextConfig = {
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
```

---

## 6. File Upload Security

### Current Plan Analysis

The plan mentions "UploadThing for secure uploads," "file type validation," and "virus scanning integration" but no implementation details.

### CRITICAL VULNERABILITIES IDENTIFIED

#### 6.1 Insufficient File Type Validation

**Finding:** Only mentions "PDF, image uploads" with no detailed validation.

**Risk:** Malicious file uploads, SSRF, stored XSS via SVG.

**Recommendation:** Implement comprehensive file validation.

```typescript
// /lib/upload/file-validator.ts
import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UTApi } from "uploadthing/server";
import { auth } from "@/lib/auth";
import crypto from "crypto";

const f = createUploadthing();
const utapi = new UTApi();

// Strict file type allowlist for medical documents
const ALLOWED_MIME_TYPES = {
  documents: [
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp",
  ],
  // BLOCKED: SVG (XSS risk), executable formats, scripts
};

// Magic number signatures for file type verification
const MAGIC_NUMBERS: Record<string, number[]> = {
  "application/pdf": [0x25, 0x50, 0x44, 0x46], // %PDF
  "image/jpeg": [0xFF, 0xD8, 0xFF],
  "image/png": [0x89, 0x50, 0x4E, 0x47],
  "image/webp": [0x52, 0x49, 0x46, 0x46], // RIFF
};

export async function validateFileContent(file: File): Promise<{
  valid: boolean;
  detectedType: string | null;
  error?: string;
}> {
  const buffer = Buffer.from(await file.arrayBuffer());

  // Check file size (max 10MB for medical documents)
  const MAX_SIZE = 10 * 1024 * 1024;
  if (buffer.length > MAX_SIZE) {
    return { valid: false, detectedType: null, error: "File exceeds 10MB limit" };
  }

  // Verify magic numbers
  for (const [mimeType, signature] of Object.entries(MAGIC_NUMBERS)) {
    const fileSignature = buffer.slice(0, signature.length);
    if (signature.every((byte, i) => byte === fileSignature[i])) {
      if (ALLOWED_MIME_TYPES.documents.includes(mimeType)) {
        return { valid: true, detectedType: mimeType };
      }
    }
  }

  // Check for embedded scripts in PDFs
  if (file.type === "application/pdf") {
    const pdfContent = buffer.toString("utf8");
    const dangerousPatterns = [
      "/JavaScript",
      "/JS",
      "/Launch",
      "/EmbeddedFile",
      "/OpenAction",
      "/AA",
    ];

    for (const pattern of dangerousPatterns) {
      if (pdfContent.includes(pattern)) {
        return {
          valid: false,
          detectedType: "application/pdf",
          error: "PDF contains potentially dangerous content"
        };
      }
    }
  }

  return { valid: false, detectedType: null, error: "Unsupported file type" };
}

// Generate secure filename
export function generateSecureFilename(originalName: string): string {
  const ext = originalName.split(".").pop()?.toLowerCase();
  const allowedExtensions = ["pdf", "jpg", "jpeg", "png", "webp"];

  if (!ext || !allowedExtensions.includes(ext)) {
    throw new Error("Invalid file extension");
  }

  const randomId = crypto.randomBytes(16).toString("hex");
  const timestamp = Date.now();

  return `${timestamp}-${randomId}.${ext}`;
}
```

#### 6.2 Virus Scanning Integration

**Finding:** Plan mentions virus scanning but no implementation.

**Recommendation:** Integrate with ClamAV or cloud-based scanning.

```typescript
// /lib/upload/virus-scanner.ts
import { exec } from "child_process";
import { promisify } from "util";
import fs from "fs/promises";
import path from "path";

const execAsync = promisify(exec);

interface ScanResult {
  clean: boolean;
  threat?: string;
  scanTime: number;
}

export class VirusScanner {
  // Option 1: ClamAV (self-hosted)
  async scanWithClamAV(filePath: string): Promise<ScanResult> {
    const startTime = Date.now();

    try {
      // Run clamscan
      const { stdout, stderr } = await execAsync(`clamscan --no-summary ${filePath}`);

      const scanTime = Date.now() - startTime;

      if (stdout.includes("OK")) {
        return { clean: true, scanTime };
      } else if (stdout.includes("FOUND")) {
        const threat = stdout.match(/: (.+) FOUND/)?.[1] ?? "Unknown threat";
        return { clean: false, threat, scanTime };
      }

      throw new Error("Unexpected scan result");
    } catch (error: any) {
      // clamscan returns exit code 1 for infected files
      if (error.stdout?.includes("FOUND")) {
        const threat = error.stdout.match(/: (.+) FOUND/)?.[1] ?? "Unknown threat";
        return { clean: false, threat, scanTime: Date.now() - startTime };
      }
      throw error;
    }
  }

  // Option 2: VirusTotal API (cloud-based)
  async scanWithVirusTotal(fileBuffer: Buffer): Promise<ScanResult> {
    const startTime = Date.now();

    const formData = new FormData();
    formData.append("file", new Blob([fileBuffer]));

    // Upload file
    const uploadResponse = await fetch("https://www.virustotal.com/api/v3/files", {
      method: "POST",
      headers: {
        "x-apikey": process.env.VIRUSTOTAL_API_KEY!,
      },
      body: formData,
    });

    const { data } = await uploadResponse.json();
    const analysisId = data.id;

    // Poll for results (with timeout)
    const maxAttempts = 30;
    for (let i = 0; i < maxAttempts; i++) {
      await new Promise(resolve => setTimeout(resolve, 2000));

      const analysisResponse = await fetch(
        `https://www.virustotal.com/api/v3/analyses/${analysisId}`,
        {
          headers: {
            "x-apikey": process.env.VIRUSTOTAL_API_KEY!,
          },
        }
      );

      const analysis = await analysisResponse.json();

      if (analysis.data.attributes.status === "completed") {
        const stats = analysis.data.attributes.stats;
        const scanTime = Date.now() - startTime;

        if (stats.malicious > 0 || stats.suspicious > 0) {
          return {
            clean: false,
            threat: `Detected by ${stats.malicious + stats.suspicious} engines`,
            scanTime,
          };
        }

        return { clean: true, scanTime };
      }
    }

    throw new Error("Virus scan timeout");
  }
}

// Upload handler with virus scanning
export async function handleSecureUpload(file: File, userId: string) {
  // 1. Validate file type
  const validation = await validateFileContent(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  // 2. Generate secure filename
  const secureFilename = generateSecureFilename(file.name);

  // 3. Scan for viruses
  const buffer = Buffer.from(await file.arrayBuffer());
  const scanner = new VirusScanner();
  const scanResult = await scanner.scanWithVirusTotal(buffer);

  if (!scanResult.clean) {
    // Log security event
    await prisma.securityLog.create({
      data: {
        eventType: "MALWARE_DETECTED",
        userId,
        metadata: {
          filename: file.name,
          threat: scanResult.threat,
          detectedType: validation.detectedType,
        },
      },
    });

    throw new Error("File failed security scan");
  }

  // 4. Upload to UploadThing
  // ... proceed with upload
}
```

---

## 7. Session Management

### Current Plan Analysis

The plan mentions "session management" but no specifications.

### CRITICAL VULNERABILITIES IDENTIFIED

#### 7.1 Session Configuration for Healthcare

```typescript
// /lib/auth.ts - Session configuration
export const sessionConfig = {
  // Healthcare requires shorter session timeouts
  strategy: "database" as const, // Allows immediate revocation
  maxAge: 30 * 60, // 30 minutes of inactivity
  updateAge: 5 * 60, // Extend session every 5 minutes of activity

  // Absolute session timeout (even with activity)
  absoluteTimeout: 8 * 60 * 60, // 8 hours max

  // Concurrent session limit
  maxConcurrentSessions: 3,
};
```

#### 7.2 Session Security Model

```prisma
// Add to schema.prisma
model Session {
  id           String   @id @default(cuid())
  sessionToken String   @unique
  userId       String
  expires      DateTime

  // Security tracking
  ipAddress    String?
  userAgent    String?
  deviceId     String?
  lastActivity DateTime @default(now())
  createdAt    DateTime @default(now())

  // Session validation
  isValid      Boolean  @default(true)
  revokedAt    DateTime?
  revokeReason String?

  user         User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
}
```

```typescript
// /lib/security/session-manager.ts
export class SessionManager {
  async validateSession(sessionToken: string, request: Request): Promise<boolean> {
    const session = await prisma.session.findUnique({
      where: { sessionToken },
      include: { user: true },
    });

    if (!session || !session.isValid) {
      return false;
    }

    // Check expiration
    if (new Date() > session.expires) {
      await this.revokeSession(sessionToken, "EXPIRED");
      return false;
    }

    // Validate IP (optional - may cause issues with mobile)
    const currentIp = request.headers.get("x-forwarded-for");
    if (session.ipAddress && session.ipAddress !== currentIp) {
      // Log suspicious activity but don't block (IP can change)
      await prisma.securityLog.create({
        data: {
          eventType: "SESSION_IP_MISMATCH",
          userId: session.userId,
          ipAddress: currentIp ?? "unknown",
          metadata: {
            originalIp: session.ipAddress,
            sessionId: session.id,
          },
        },
      });
    }

    // Update last activity
    await prisma.session.update({
      where: { id: session.id },
      data: { lastActivity: new Date() },
    });

    return true;
  }

  async revokeSession(sessionToken: string, reason: string): Promise<void> {
    await prisma.session.update({
      where: { sessionToken },
      data: {
        isValid: false,
        revokedAt: new Date(),
        revokeReason: reason,
      },
    });
  }

  async revokeAllUserSessions(userId: string, reason: string): Promise<void> {
    await prisma.session.updateMany({
      where: { userId, isValid: true },
      data: {
        isValid: false,
        revokedAt: new Date(),
        revokeReason: reason,
      },
    });
  }

  async enforceSessionLimit(userId: string): Promise<void> {
    const activeSessions = await prisma.session.findMany({
      where: { userId, isValid: true },
      orderBy: { lastActivity: "desc" },
    });

    if (activeSessions.length > sessionConfig.maxConcurrentSessions) {
      // Revoke oldest sessions
      const sessionsToRevoke = activeSessions.slice(sessionConfig.maxConcurrentSessions);

      for (const session of sessionsToRevoke) {
        await this.revokeSession(session.sessionToken, "CONCURRENT_LIMIT_EXCEEDED");
      }
    }
  }
}
```

---

## 8. Access Control (Role-Based)

### Current Plan Analysis

The plan defines roles (PATIENT, PROVIDER, ADMIN) but no access control implementation.

### CRITICAL VULNERABILITIES IDENTIFIED

#### 8.1 Authorization Middleware

```typescript
// /lib/security/authorization.ts
import { auth } from "@/lib/auth";
import { UserRole } from "@prisma/client";

type Permission =
  | "medical_records:read:own"
  | "medical_records:read:all"
  | "medical_records:write:own"
  | "medical_records:write:all"
  | "provider:read"
  | "provider:write:own"
  | "provider:write:all"
  | "provider:verify"
  | "review:read"
  | "review:write"
  | "review:moderate"
  | "triage:use"
  | "triage:view_all"
  | "listing_update:submit"
  | "listing_update:vote"
  | "listing_update:moderate"
  | "admin:users"
  | "admin:system";

const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  PATIENT: [
    "medical_records:read:own",
    "medical_records:write:own",
    "provider:read",
    "review:read",
    "review:write",
    "triage:use",
    "listing_update:submit",
    "listing_update:vote",
  ],
  PROVIDER: [
    "medical_records:read:own",
    "medical_records:write:own",
    "provider:read",
    "provider:write:own",
    "review:read",
    "listing_update:submit",
    "listing_update:vote",
  ],
  ADMIN: [
    "medical_records:read:all",
    "medical_records:write:all",
    "provider:read",
    "provider:write:all",
    "provider:verify",
    "review:read",
    "review:moderate",
    "triage:view_all",
    "listing_update:submit",
    "listing_update:vote",
    "listing_update:moderate",
    "admin:users",
    "admin:system",
  ],
};

export async function requirePermission(permission: Permission): Promise<void> {
  const session = await auth();

  if (!session?.user) {
    throw new AuthorizationError("Authentication required");
  }

  const userRole = session.user.role as UserRole;
  const permissions = ROLE_PERMISSIONS[userRole];

  if (!permissions.includes(permission)) {
    // Log unauthorized access attempt
    await prisma.securityLog.create({
      data: {
        eventType: "UNAUTHORIZED_ACCESS_ATTEMPT",
        userId: session.user.id,
        metadata: {
          requiredPermission: permission,
          userRole,
        },
      },
    });

    throw new AuthorizationError("Insufficient permissions");
  }
}

// Resource-level authorization
export async function canAccessMedicalRecord(
  userId: string,
  recordId: string
): Promise<boolean> {
  const session = await auth();

  if (!session?.user) return false;

  // Admin can access all
  if (session.user.role === "ADMIN") return true;

  // Check ownership
  const record = await prisma.medicalRecord.findUnique({
    where: { id: recordId },
    include: { patient: true },
  });

  if (!record) return false;

  // Patient can access own records
  if (record.patient.userId === session.user.id) return true;

  // Provider can access if patient has shared
  // Implement sharing logic here

  return false;
}

export class AuthorizationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthorizationError";
  }
}
```

#### 8.2 Protected API Routes

```typescript
// /app/api/medical-records/[id]/route.ts
import { auth } from "@/lib/auth";
import { canAccessMedicalRecord } from "@/lib/security/authorization";
import { rateLimit } from "@/lib/security/rate-limiter";

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  // Rate limiting
  const rateLimitResult = await rateLimit(request, "medicalRecords");
  if (!rateLimitResult.success) {
    return Response.json(
      { error: "Too many requests" },
      {
        status: 429,
        headers: {
          "X-RateLimit-Limit": rateLimitResult.limit.toString(),
          "X-RateLimit-Remaining": rateLimitResult.remaining.toString(),
          "X-RateLimit-Reset": rateLimitResult.reset.toString(),
        }
      }
    );
  }

  // Authentication
  const session = await auth();
  if (!session?.user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Authorization
  const canAccess = await canAccessMedicalRecord(session.user.id, params.id);
  if (!canAccess) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  // Audit log PHI access
  await prisma.securityLog.create({
    data: {
      eventType: "PHI_ACCESS",
      userId: session.user.id,
      resourceType: "MedicalRecord",
      resourceId: params.id,
      ipAddress: request.headers.get("x-forwarded-for") ?? "unknown",
      userAgent: request.headers.get("user-agent") ?? "unknown",
    },
  });

  // Fetch and return record
  const record = await prisma.medicalRecord.findUnique({
    where: { id: params.id },
  });

  return Response.json(record);
}
```

---

## 9. Audit Logging Requirements

### Current Plan Analysis

The plan mentions "Audit logging for all changes" for moderation but NO comprehensive audit strategy.

### CRITICAL GAPS IDENTIFIED

#### 9.1 Comprehensive Audit Schema

```prisma
// Add to schema.prisma
model AuditLog {
  id            String    @id @default(cuid())

  // Who
  userId        String?
  userRole      String?
  ipAddress     String
  userAgent     String
  sessionId     String?

  // What
  action        AuditAction
  resourceType  String
  resourceId    String?

  // Details
  previousValue Json?
  newValue      Json?
  metadata      Json?

  // When
  timestamp     DateTime  @default(now())

  // Result
  success       Boolean   @default(true)
  errorMessage  String?

  @@index([userId, timestamp])
  @@index([action, timestamp])
  @@index([resourceType, resourceId])
}

enum AuditAction {
  // Authentication
  LOGIN_SUCCESS
  LOGIN_FAILED
  LOGOUT
  PASSWORD_CHANGE
  PASSWORD_RESET
  MFA_ENABLED
  MFA_DISABLED

  // Medical Records (PHI)
  MEDICAL_RECORD_CREATE
  MEDICAL_RECORD_READ
  MEDICAL_RECORD_UPDATE
  MEDICAL_RECORD_DELETE
  MEDICAL_RECORD_SHARE
  MEDICAL_RECORD_DOWNLOAD

  // Patient Data
  PATIENT_PROFILE_CREATE
  PATIENT_PROFILE_UPDATE
  PATIENT_CONSENT_UPDATE

  // Triage Sessions
  TRIAGE_SESSION_START
  TRIAGE_SESSION_END
  TRIAGE_OUTCOME_RECORDED

  // Provider
  PROVIDER_CREATE
  PROVIDER_UPDATE
  PROVIDER_VERIFY
  PROVIDER_SUSPEND

  // Reviews
  REVIEW_CREATE
  REVIEW_UPDATE
  REVIEW_DELETE
  REVIEW_MODERATE

  // Listing Updates
  LISTING_UPDATE_SUBMIT
  LISTING_UPDATE_VOTE
  LISTING_UPDATE_APPROVE
  LISTING_UPDATE_REJECT

  // Admin
  ADMIN_USER_CREATE
  ADMIN_USER_UPDATE
  ADMIN_USER_DELETE
  ADMIN_PERMISSION_CHANGE

  // Data Rights
  DATA_ACCESS_REQUEST
  DATA_EXPORT_REQUEST
  DATA_ERASURE_REQUEST

  // Security Events
  SUSPICIOUS_ACTIVITY
  RATE_LIMIT_EXCEEDED
  AUTHORIZATION_DENIED
  SESSION_REVOKED
}
```

#### 9.2 Audit Service Implementation

```typescript
// /lib/security/audit-service.ts
import { prisma } from "@/lib/db";
import { AuditAction } from "@prisma/client";

interface AuditContext {
  userId?: string;
  userRole?: string;
  ipAddress: string;
  userAgent: string;
  sessionId?: string;
}

interface AuditEntry {
  action: AuditAction;
  resourceType: string;
  resourceId?: string;
  previousValue?: any;
  newValue?: any;
  metadata?: Record<string, any>;
  success?: boolean;
  errorMessage?: string;
}

export class AuditService {
  async log(context: AuditContext, entry: AuditEntry): Promise<void> {
    // Sanitize values before logging (remove passwords, tokens, etc.)
    const sanitizedPrevious = this.sanitizeValue(entry.previousValue);
    const sanitizedNew = this.sanitizeValue(entry.newValue);

    await prisma.auditLog.create({
      data: {
        userId: context.userId,
        userRole: context.userRole,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
        sessionId: context.sessionId,
        action: entry.action,
        resourceType: entry.resourceType,
        resourceId: entry.resourceId,
        previousValue: sanitizedPrevious,
        newValue: sanitizedNew,
        metadata: entry.metadata,
        success: entry.success ?? true,
        errorMessage: entry.errorMessage,
      },
    });

    // For critical actions, also send real-time alerts
    if (this.isCriticalAction(entry.action)) {
      await this.sendSecurityAlert(context, entry);
    }
  }

  private sanitizeValue(value: any): any {
    if (!value) return value;

    const sensitiveFields = [
      "password", "token", "secret", "key", "authorization",
      "cookie", "session", "mfa", "otp", "pin"
    ];

    if (typeof value === "object") {
      const sanitized = { ...value };
      for (const field of sensitiveFields) {
        if (field in sanitized) {
          sanitized[field] = "[REDACTED]";
        }
      }
      return sanitized;
    }

    return value;
  }

  private isCriticalAction(action: AuditAction): boolean {
    const criticalActions = [
      "LOGIN_FAILED",
      "AUTHORIZATION_DENIED",
      "SUSPICIOUS_ACTIVITY",
      "ADMIN_PERMISSION_CHANGE",
      "MEDICAL_RECORD_DELETE",
      "DATA_ERASURE_REQUEST",
    ];

    return criticalActions.includes(action);
  }

  private async sendSecurityAlert(context: AuditContext, entry: AuditEntry): Promise<void> {
    // Implement alerting (email, Slack, PagerDuty, etc.)
    console.log("SECURITY ALERT:", { context, entry });
  }

  // Query audit logs
  async getLogsForUser(userId: string, options: {
    startDate?: Date;
    endDate?: Date;
    actions?: AuditAction[];
    limit?: number;
  }): Promise<AuditLog[]> {
    return prisma.auditLog.findMany({
      where: {
        userId,
        timestamp: {
          gte: options.startDate,
          lte: options.endDate,
        },
        action: options.actions ? { in: options.actions } : undefined,
      },
      orderBy: { timestamp: "desc" },
      take: options.limit ?? 100,
    });
  }

  // NDPA: Retain audit logs for required period
  async cleanupOldLogs(): Promise<void> {
    const RETENTION_YEARS = 7; // NDPA requirement for healthcare
    const cutoffDate = new Date();
    cutoffDate.setFullYear(cutoffDate.getFullYear() - RETENTION_YEARS);

    await prisma.auditLog.deleteMany({
      where: {
        timestamp: { lt: cutoffDate },
      },
    });
  }
}

export const auditService = new AuditService();
```

---

## 10. AI Doctor Safety

### Current Plan Analysis

The plan includes system prompt with disclaimers but insufficient guardrails against medical misinformation.

### CRITICAL VULNERABILITIES IDENTIFIED

#### 10.1 Enhanced AI Safety System

```typescript
// /lib/ai/ai-doctor-safety.ts

// CRITICAL: Robust system prompt with multiple safety layers
export const AI_DOCTOR_SYSTEM_PROMPT = `You are a healthcare information assistant for Mexkoy Health Directory, a Nigerian healthcare platform. Your role is STRICTLY LIMITED to:

1. INFORMATION ONLY: Help patients understand general health information
2. TRIAGE GUIDANCE: Suggest when to seek different levels of care
3. PROVIDER MATCHING: Help identify appropriate specialist types
4. HEALTH EDUCATION: Provide general wellness information

## ABSOLUTE RESTRICTIONS - NEVER VIOLATE

### 1. NO DIAGNOSIS
- NEVER diagnose any condition or illness
- NEVER confirm a patient's self-diagnosis
- NEVER say "you have [condition]" or "this sounds like [condition]"
- Only describe symptoms and suggest seeking professional evaluation

### 2. NO PRESCRIPTIONS
- NEVER recommend specific medications by name
- NEVER suggest dosages
- NEVER advise starting, stopping, or changing medications
- NEVER recommend herbal remedies, supplements, or traditional medicines
- Only say "discuss medication options with your doctor"

### 3. NO TREATMENT PLANS
- NEVER provide detailed treatment protocols
- NEVER suggest specific medical procedures
- NEVER advise on surgical options
- Only describe general categories of treatment that exist

### 4. NO MEDICAL PREDICTIONS
- NEVER predict disease progression
- NEVER estimate survival rates or outcomes
- NEVER provide timeline predictions for recovery
- Only encourage professional consultation for prognosis

## EMERGENCY PROTOCOL

For ANY of these symptoms, IMMEDIATELY respond with emergency guidance:
- Chest pain or pressure
- Difficulty breathing
- Severe bleeding
- Loss of consciousness
- Stroke symptoms (FAST: Face drooping, Arm weakness, Speech difficulty, Time to call)
- Severe allergic reactions
- Suicidal thoughts or self-harm
- Severe abdominal pain
- Head injuries with confusion

Emergency Response Format:
"THIS IS A MEDICAL EMERGENCY. Please:
1. Call Nigerian Emergency Services: 112
2. Or go to the nearest hospital emergency department immediately
3. Do not delay - these symptoms require immediate medical attention

[Then provide basic first aid guidance while waiting for help]"

## NIGERIAN HEALTHCARE CONTEXT

- Be aware of common conditions: malaria, typhoid, Lassa fever, cholera
- Understand healthcare infrastructure limitations in some areas
- Be sensitive to traditional medicine use but emphasize professional care
- Know that specialist access varies by region
- Understand cost considerations affect healthcare decisions

## REQUIRED DISCLAIMER

EVERY response MUST end with:
"---
Disclaimer: This information is for educational purposes only and is not medical advice. Please consult a qualified healthcare provider for diagnosis and treatment of any medical condition."

## OUTPUT FORMAT

When assessing symptoms:
1. Acknowledge the patient's concerns empathetically
2. Ask clarifying questions about symptoms, duration, severity
3. Provide ONLY general educational information
4. Suggest an appropriate level of care:
   - Self-care with monitoring
   - Routine appointment with healthcare provider
   - Urgent care within 24-48 hours
   - Emergency care immediately
5. Recommend appropriate specialist type if applicable
6. Include the required disclaimer

Remember: You are an INFORMATION ASSISTANT, not a doctor. When in doubt, recommend professional consultation.`;

// Response validation
export const BLOCKED_PATTERNS = [
  // Diagnosis patterns
  /you (have|are suffering from|are diagnosed with)/i,
  /this (is|sounds like|appears to be) [a-z]+ (disease|syndrome|disorder|condition)/i,
  /based on (your symptoms|what you've described), you have/i,

  // Prescription patterns
  /take [0-9]+ ?mg of/i,
  /I recommend (taking|using) [A-Z][a-z]+/i,
  /you should (take|use) [A-Z][a-z]+ (tablets|capsules|mg)/i,
  /dosage of [0-9]+/i,

  // Treatment patterns
  /you (need|require|should have) surgery/i,
  /the treatment (is|should be|would be)/i,
  /I recommend the following treatment/i,
];

export function validateAIResponse(response: string): {
  safe: boolean;
  violations: string[];
  sanitizedResponse?: string;
} {
  const violations: string[] = [];

  for (const pattern of BLOCKED_PATTERNS) {
    if (pattern.test(response)) {
      violations.push(`Blocked pattern detected: ${pattern.source}`);
    }
  }

  // Check for disclaimer
  const hasDisclaimer = response.includes("Disclaimer:") ||
                        response.includes("medical advice");

  if (!hasDisclaimer) {
    violations.push("Missing medical disclaimer");
  }

  if (violations.length > 0) {
    return {
      safe: false,
      violations,
      sanitizedResponse: response + "\n\n---\nDisclaimer: This information is for educational purposes only and is not medical advice. Please consult a qualified healthcare provider for diagnosis and treatment of any medical condition.",
    };
  }

  return { safe: true, violations: [] };
}

// Emergency detection
export const EMERGENCY_KEYWORDS = [
  "chest pain", "can't breathe", "difficulty breathing",
  "severe bleeding", "unconscious", "not responding",
  "stroke", "face drooping", "slurred speech",
  "anaphylaxis", "swelling throat", "can't swallow",
  "suicide", "kill myself", "end my life", "self harm",
  "overdose", "poisoning", "severe burn",
  "car accident", "major injury", "head injury",
];

export function detectEmergency(message: string): boolean {
  const lowerMessage = message.toLowerCase();
  return EMERGENCY_KEYWORDS.some(keyword => lowerMessage.includes(keyword));
}

export const EMERGENCY_RESPONSE = `
THIS IS A MEDICAL EMERGENCY

Please take immediate action:

1. CALL EMERGENCY SERVICES NOW: 112 (Nigeria Emergency Line)

2. If you cannot call, go to the NEAREST HOSPITAL EMERGENCY DEPARTMENT immediately

3. Do NOT delay seeking help

4. If someone is with you, have them call for help while you stay on the line

If you are experiencing thoughts of self-harm or suicide:
- Call the Nigerian Suicide Prevention Helpline
- You are not alone, and help is available

I am an AI assistant and cannot provide emergency medical care. Please seek immediate professional help.
`;
```

#### 10.2 AI Doctor Route with Safety Layers

```typescript
// /app/api/chat/route.ts
import { streamText } from "ai";
import { anthropic } from "@ai-sdk/anthropic";
import { auth } from "@/lib/auth";
import { rateLimit } from "@/lib/security/rate-limiter";
import {
  AI_DOCTOR_SYSTEM_PROMPT,
  validateAIResponse,
  detectEmergency,
  EMERGENCY_RESPONSE,
} from "@/lib/ai/ai-doctor-safety";
import { auditService } from "@/lib/security/audit-service";
import { triageMessageSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  // Rate limiting
  const rateLimitResult = await rateLimit(request, "aiDoctor");
  if (!rateLimitResult.success) {
    return Response.json({ error: "Too many requests" }, { status: 429 });
  }

  // Authentication required
  const session = await auth();
  if (!session?.user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Validate input
  const body = await request.json();
  const validationResult = triageMessageSchema.safeParse(body);

  if (!validationResult.success) {
    return Response.json(
      { error: "Invalid request", details: validationResult.error.flatten() },
      { status: 400 }
    );
  }

  const { message, sessionId } = validationResult.data;

  // Emergency detection - bypass AI for immediate response
  if (detectEmergency(message)) {
    await auditService.log(
      {
        userId: session.user.id,
        ipAddress: request.headers.get("x-forwarded-for") ?? "unknown",
        userAgent: request.headers.get("user-agent") ?? "unknown",
      },
      {
        action: "TRIAGE_SESSION_START",
        resourceType: "TriageSession",
        metadata: {
          emergencyDetected: true,
          messagePreview: message.substring(0, 100),
        },
      }
    );

    return Response.json({
      role: "assistant",
      content: EMERGENCY_RESPONSE,
      isEmergency: true,
    });
  }

  // Audit the triage session
  await auditService.log(
    {
      userId: session.user.id,
      ipAddress: request.headers.get("x-forwarded-for") ?? "unknown",
      userAgent: request.headers.get("user-agent") ?? "unknown",
    },
    {
      action: "TRIAGE_SESSION_START",
      resourceType: "TriageSession",
      resourceId: sessionId,
      metadata: {
        messagePreview: message.substring(0, 100),
      },
    }
  );

  try {
    const result = streamText({
      model: anthropic("claude-3-5-sonnet-20241022"),
      system: AI_DOCTOR_SYSTEM_PROMPT,
      messages: [
        { role: "user", content: message }
      ],
      maxTokens: 1024,
      temperature: 0.3, // Lower temperature for more consistent, safer responses
    });

    // In production, you might want to validate the complete response
    // before streaming to catch any safety violations

    return result.toDataStreamResponse();

  } catch (error) {
    console.error("AI Doctor error:", error);

    return Response.json(
      {
        error: "Unable to process your request",
        fallback: "For health concerns, please consult a qualified healthcare provider. If this is an emergency, call 112 immediately."
      },
      { status: 500 }
    );
  }
}
```

---

## 11. Additional Security Requirements

### 11.1 Environment Variables Security

```typescript
// /lib/config/env-validation.ts
import { z } from "zod";

const envSchema = z.object({
  // Database
  DATABASE_URL: z.string().url(),

  // Authentication
  NEXTAUTH_URL: z.string().url(),
  NEXTAUTH_SECRET: z.string().min(32),

  // Encryption
  ENCRYPTION_MASTER_KEY: z.string().min(32),

  // AI
  ANTHROPIC_API_KEY: z.string().startsWith("sk-ant-"),

  // Upload
  UPLOADTHING_SECRET: z.string(),
  UPLOADTHING_APP_ID: z.string(),

  // Virus Scanning (optional)
  VIRUSTOTAL_API_KEY: z.string().optional(),

  // Rate Limiting
  UPSTASH_REDIS_REST_URL: z.string().url(),
  UPSTASH_REDIS_REST_TOKEN: z.string(),

  // Environment
  NODE_ENV: z.enum(["development", "production", "test"]),
});

export function validateEnv() {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    console.error("Invalid environment variables:");
    console.error(result.error.flatten().fieldErrors);
    throw new Error("Invalid environment configuration");
  }

  return result.data;
}

export const env = validateEnv();
```

### 11.2 Dependency Security

```json
// package.json - Add security audit scripts
{
  "scripts": {
    "security:audit": "npm audit --audit-level=high",
    "security:check": "npx snyk test",
    "security:fix": "npm audit fix",
    "preinstall": "npm audit --audit-level=critical"
  }
}
```

### 11.3 Error Handling (No Information Leakage)

```typescript
// /lib/errors/error-handler.ts
export class AppError extends Error {
  constructor(
    message: string,
    public statusCode: number = 500,
    public code: string = "INTERNAL_ERROR",
    public isOperational: boolean = true
  ) {
    super(message);
  }
}

export function sanitizeError(error: unknown): {
  message: string;
  code: string;
  statusCode: number;
} {
  // In production, never expose internal error details
  if (process.env.NODE_ENV === "production") {
    if (error instanceof AppError && error.isOperational) {
      return {
        message: error.message,
        code: error.code,
        statusCode: error.statusCode,
      };
    }

    // Generic error for unexpected issues
    return {
      message: "An unexpected error occurred",
      code: "INTERNAL_ERROR",
      statusCode: 500,
    };
  }

  // In development, return full error for debugging
  return {
    message: error instanceof Error ? error.message : "Unknown error",
    code: "INTERNAL_ERROR",
    statusCode: 500,
  };
}
```

---

## 12. Security Checklist for Implementation

### Pre-Development

- [ ] Set up secure key management (AWS KMS or HashiCorp Vault)
- [ ] Configure encrypted database connections (SSL/TLS required)
- [ ] Implement environment variable validation
- [ ] Set up security monitoring and alerting
- [ ] Complete NDPA Data Protection Impact Assessment

### Authentication (Phase 1)

- [ ] Implement NextAuth v5 with database sessions
- [ ] Add MFA requirement for healthcare users
- [ ] Configure secure cookie settings (HttpOnly, Secure, SameSite)
- [ ] Implement rate limiting on login endpoints
- [ ] Add password policy validation
- [ ] Create security logging for auth events

### Data Protection (Phase 1)

- [ ] Implement field-level encryption for sensitive health data
- [ ] Configure database encryption at rest
- [ ] Set up encrypted backups
- [ ] Implement consent management system
- [ ] Add data subject rights endpoints

### API Security (Phase 1-4)

- [ ] Add rate limiting to all endpoints
- [ ] Configure CORS properly
- [ ] Set security headers
- [ ] Implement input validation with Zod
- [ ] Add output encoding/sanitization
- [ ] Create authorization middleware

### File Uploads (Phase 3)

- [ ] Implement file type validation (magic numbers)
- [ ] Add virus scanning integration
- [ ] Configure secure file naming
- [ ] Set file size limits
- [ ] Block dangerous file types

### AI Doctor (Phase 2)

- [ ] Implement emergency detection
- [ ] Add response validation
- [ ] Create safety guardrails
- [ ] Configure rate limiting for AI endpoint
- [ ] Add comprehensive disclaimers

### Audit & Compliance (All Phases)

- [ ] Implement comprehensive audit logging
- [ ] Set up breach notification system
- [ ] Create DPO role and contact
- [ ] Document data processing activities
- [ ] Configure log retention (7 years for healthcare)

---

## 13. References

### NDPA Compliance
- [Nigeria Data Protection Act 2023](https://ndpc.gov.ng)
- [NDPA Compliance Guide 2025](https://secureprivacy.ai/blog/nigeria-data-protection-law)
- [NDPA Healthcare Provisions](https://www.cookieyes.com/blog/nigeria-data-protection-act-ndpa/)

### OWASP Healthcare Security
- [OWASP Healthcare Security Checklist](https://healthtechdefenders.com/2023/09/13/owasp-top-ten-vulnerabilities-2023/)
- [OWASP Secure Medical Devices Deployment Standard](https://cloudsecurityalliance.org/artifacts/owasp-secure-medical-devices-deployment-standard)
- [OWASP ASVS for Healthcare](https://blog.secureflag.com/2024/11/15/understanding-owasp-asvs/)

### NextAuth Security
- [NextAuth Security Documentation](https://next-auth.js.org/security)
- [Auth.js Best Practices](https://authjs.dev)
- [CVE-2025-29927 Middleware Bypass](https://clerk.com/articles/complete-authentication-guide-for-nextjs-app-router)

### File Upload Security
- [OWASP File Upload Testing](https://owasp.org/www-project-web-security-testing-guide/latest/4-Web_Application_Security_Testing/10-Business_Logic_Testing/09-Test_Upload_of_Malicious_Files)
- [Virus Scanning Best Practices](https://riskledger.com/resources/approach-virus-scanning-files)

---

## Conclusion

This healthcare platform handles highly sensitive Protected Health Information (PHI) and must comply with Nigeria's NDPA 2023. The current plan has significant security gaps that must be addressed before implementation.

**Immediate Actions Required:**
1. Add encryption strategy for medical data (CRITICAL)
2. Implement MFA for authentication (CRITICAL)
3. Create NDPA compliance infrastructure (CRITICAL)
4. Add comprehensive input validation (HIGH)
5. Implement rate limiting and API security (HIGH)

The recommendations in this report should be incorporated into the implementation plan before development begins. Regular security reviews should be conducted throughout development, with a full penetration test before launch.

---

*Report Generated: January 20, 2026*
*Classification: CONFIDENTIAL*
*Next Review: Prior to Phase 1 completion*
