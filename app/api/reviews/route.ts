import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { reviewSchema } from "@/lib/validations"

export async function GET(request: NextRequest) {
  try {
    const providerId = request.nextUrl.searchParams.get("providerId")
    const page = parseInt(request.nextUrl.searchParams.get("page") || "1")
    const limit = parseInt(request.nextUrl.searchParams.get("limit") || "10")

    if (!providerId) {
      return NextResponse.json(
        { error: "providerId is required" },
        { status: 400 }
      )
    }

    const skip = (page - 1) * limit

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where: {
          providerId,
          deletedAt: null,
        },
        include: {
          user: {
            select: {
              name: true,
              image: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.review.count({
        where: {
          providerId,
          deletedAt: null,
        },
      }),
    ])

    return NextResponse.json({
      reviews,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error("Failed to fetch reviews:", error)
    return NextResponse.json(
      { error: "Failed to fetch reviews" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const validated = reviewSchema.safeParse(body)

    if (!validated.success) {
      return NextResponse.json(
        { error: "Invalid data", details: validated.error.flatten() },
        { status: 400 }
      )
    }

    const { providerId, rating, title, comment } = validated.data

    // Check if provider exists
    const provider = await prisma.provider.findUnique({
      where: { id: providerId },
    })

    if (!provider) {
      return NextResponse.json({ error: "Provider not found" }, { status: 404 })
    }

    // Check if user already reviewed this provider
    const existingReview = await prisma.review.findUnique({
      where: {
        userId_providerId: {
          userId: session.user.id,
          providerId,
        },
      },
    })

    if (existingReview) {
      return NextResponse.json(
        { error: "You have already reviewed this provider" },
        { status: 400 }
      )
    }

    // Create review and update provider stats in transaction
    const review = await prisma.$transaction(async (tx) => {
      const newReview = await tx.review.create({
        data: {
          userId: session.user.id,
          providerId,
          rating,
          title,
          comment,
        },
        include: {
          user: {
            select: {
              name: true,
              image: true,
            },
          },
        },
      })

      // Calculate new average rating
      const reviews = await tx.review.findMany({
        where: { providerId, deletedAt: null },
        select: { rating: true },
      })

      const totalReviews = reviews.length
      const averageRating =
        reviews.reduce((sum: number, r: { rating: number }) => sum + r.rating, 0) / totalReviews

      // Update provider stats
      await tx.provider.update({
        where: { id: providerId },
        data: {
          totalReviews,
          averageRating: Math.round(averageRating * 10) / 10,
        },
      })

      return newReview
    })

    return NextResponse.json({ review }, { status: 201 })
  } catch (error) {
    console.error("Failed to create review:", error)
    return NextResponse.json(
      { error: "Failed to create review" },
      { status: 500 }
    )
  }
}
