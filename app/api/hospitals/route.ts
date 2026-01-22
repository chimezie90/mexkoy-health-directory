import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { z } from "zod"
import { Prisma } from "@prisma/client"

const searchSchema = z.object({
  q: z
    .string()
    .max(100, "Search query too long")
    .transform((v) => v.replace(/[^\w\s\-\.]/g, ""))
    .optional(),
  type: z.string().optional(),
  state: z.string().optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
})

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams

    const params = searchSchema.parse({
      q: searchParams.get("q") || undefined,
      type: searchParams.get("type") || undefined,
      state: searchParams.get("state") || undefined,
      page: searchParams.get("page") || 1,
      limit: searchParams.get("limit") || 12,
    })

    const where: Prisma.HospitalWhereInput = {
      isActive: true,
      deletedAt: null,
    }

    if (params.q) {
      where.OR = [
        { name: { contains: params.q, mode: "insensitive" } },
        { address: { contains: params.q, mode: "insensitive" } },
      ]
    }

    if (params.type && params.type !== "all") {
      where.type = params.type as Prisma.EnumHospitalTypeFilter
    }

    if (params.state && params.state !== "all") {
      where.stateId = params.state
    }

    const [hospitals, total] = await Promise.all([
      prisma.hospital.findMany({
        where,
        include: {
          state: { select: { name: true, code: true } },
          lga: { select: { name: true } },
        },
        orderBy: [{ isVerified: "desc" }, { averageRating: "desc" }, { name: "asc" }],
        skip: (params.page - 1) * params.limit,
        take: params.limit,
      }),
      prisma.hospital.count({ where }),
    ])

    return NextResponse.json({
      hospitals,
      pagination: {
        page: params.page,
        limit: params.limit,
        total,
        totalPages: Math.ceil(total / params.limit),
      },
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid parameters", details: error.issues },
        { status: 400 }
      )
    }

    console.error("Error fetching hospitals:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
