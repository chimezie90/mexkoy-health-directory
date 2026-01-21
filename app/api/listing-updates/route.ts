import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { listingUpdateSchema } from "@/lib/validations"

// Consensus configuration
const CONSENSUS_CONFIG = {
  votingWindowHours: 48,
}

// Whitelist of fields that can be updated through crowdsourcing
// Security: Prevents field injection attacks on sensitive fields like isVerified, userId
const ALLOWED_UPDATE_FIELDS = [
  "address",
  "phone",
  "consultationFee",
  "bio",
  "practiceName",
  "isAvailable",
] as const

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const validated = listingUpdateSchema.safeParse(body)

    if (!validated.success) {
      return NextResponse.json(
        { error: "Invalid data", details: validated.error.flatten() },
        { status: 400 }
      )
    }

    const { providerId, field, newValue } = validated.data

    // Security: Validate field against whitelist to prevent injection attacks
    if (!ALLOWED_UPDATE_FIELDS.includes(field as typeof ALLOWED_UPDATE_FIELDS[number])) {
      return NextResponse.json(
        {
          error: "This field cannot be updated through crowdsourcing",
          allowedFields: ALLOWED_UPDATE_FIELDS,
        },
        { status: 400 }
      )
    }

    // Check if provider exists
    const provider = await prisma.provider.findUnique({
      where: { id: providerId },
    })

    if (!provider) {
      return NextResponse.json({ error: "Provider not found" }, { status: 404 })
    }

    // Check for existing pending update for this field
    const existingUpdate = await prisma.listingUpdate.findFirst({
      where: {
        providerId,
        field,
        status: "PENDING",
      },
    })

    if (existingUpdate) {
      return NextResponse.json(
        {
          error: "An update for this field is already pending",
          existingUpdateId: existingUpdate.id,
        },
        { status: 400 }
      )
    }

    // Get current value for the field
    const oldValue = String(
      (provider as Record<string, unknown>)[field] ?? ""
    )

    // Calculate voting deadline
    const expiresAt = new Date()
    expiresAt.setHours(
      expiresAt.getHours() + CONSENSUS_CONFIG.votingWindowHours
    )

    // Create the listing update with initial upvote from submitter
    const listingUpdate = await prisma.$transaction(async (tx) => {
      const update = await tx.listingUpdate.create({
        data: {
          providerId,
          submittedBy: session.user.id,
          field,
          oldValue,
          newValue,
          expiresAt,
          status: "PENDING",
        },
      })

      // Auto-upvote by the submitter
      await tx.listingVote.create({
        data: {
          updateId: update.id,
          userId: session.user.id,
          vote: true,
        },
      })

      // Update vote counts
      await tx.listingUpdate.update({
        where: { id: update.id },
        data: { votesFor: 1 },
      })

      return update
    })

    return NextResponse.json({ listingUpdate }, { status: 201 })
  } catch (error) {
    console.error("Failed to create listing update:", error)
    return NextResponse.json(
      { error: "Failed to create listing update" },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const providerId = request.nextUrl.searchParams.get("providerId")
    const status = request.nextUrl.searchParams.get("status") || "PENDING"

    if (!providerId) {
      return NextResponse.json(
        { error: "providerId is required" },
        { status: 400 }
      )
    }

    const updates = await prisma.listingUpdate.findMany({
      where: {
        providerId,
        status: status as "PENDING" | "APPROVED" | "REJECTED",
      },
      include: {
        _count: {
          select: {
            votes: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    })

    return NextResponse.json({ updates })
  } catch (error) {
    console.error("Failed to fetch listing updates:", error)
    return NextResponse.json(
      { error: "Failed to fetch listing updates" },
      { status: 500 }
    )
  }
}
