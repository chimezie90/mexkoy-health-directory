import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { searchProvidersSchema } from "@/lib/validations"
import type { Prisma } from "@prisma/client"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const params = {
      query: searchParams.get("q") || undefined,
      specialtyId: searchParams.get("specialty") || undefined,
      stateId: searchParams.get("state") || undefined,
      lgaId: searchParams.get("lga") || undefined,
      practiceType: searchParams.get("type") || undefined,
      minRating: searchParams.get("minRating")
        ? parseFloat(searchParams.get("minRating")!)
        : undefined,
      isVerified: searchParams.get("verified") === "true" ? true : undefined,
      page: searchParams.get("page")
        ? parseInt(searchParams.get("page")!)
        : 1,
      limit: searchParams.get("limit")
        ? parseInt(searchParams.get("limit")!)
        : 20,
    }

    const validated = searchProvidersSchema.safeParse(params)
    if (!validated.success) {
      return NextResponse.json(
        { error: "Invalid parameters", details: validated.error.flatten() },
        { status: 400 }
      )
    }

    const {
      query,
      specialtyId,
      stateId,
      lgaId,
      practiceType,
      minRating,
      isVerified,
      page,
      limit,
    } = validated.data

    // Build where clause with proper Prisma types
    const where: Prisma.ProviderWhereInput = {
      deletedAt: null,
      isAvailable: true,
    }

    if (query) {
      where.OR = [
        { user: { name: { contains: query, mode: "insensitive" } } },
        { practiceName: { contains: query, mode: "insensitive" } },
      ]
    }

    if (specialtyId) {
      where.specialtyId = specialtyId
    }

    if (stateId) {
      where.stateId = stateId
    }

    if (lgaId) {
      where.lgaId = lgaId
    }

    if (practiceType) {
      where.practiceType = practiceType as Prisma.EnumPracticeTypeFilter
    }

    if (minRating !== undefined) {
      where.averageRating = { gte: minRating }
    }

    if (isVerified !== undefined) {
      where.isVerified = isVerified
    }

    const skip = (page - 1) * limit

    const [providers, total] = await Promise.all([
      prisma.provider.findMany({
        where,
        include: {
          user: {
            select: {
              name: true,
              image: true,
            },
          },
          specialty: {
            select: {
              name: true,
              slug: true,
            },
          },
          state: {
            select: {
              name: true,
              code: true,
            },
          },
          lga: {
            select: {
              name: true,
            },
          },
        },
        orderBy: [
          { isVerified: "desc" },
          { averageRating: "desc" },
          { totalReviews: "desc" },
        ],
        skip,
        take: limit,
      }),
      prisma.provider.count({ where }),
    ])

    return NextResponse.json({
      providers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error("Failed to fetch providers:", error)
    return NextResponse.json(
      { error: "Failed to fetch providers" },
      { status: 500 }
    )
  }
}
