import Link from "next/link"
import { prisma } from "@/lib/db"
import { ProviderCard } from "./ProviderCard"
import { ProviderViewToggle } from "./ProviderViewToggle"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight } from "lucide-react"
import type { ComponentProps } from "react"

type ProviderCardProps = ComponentProps<typeof ProviderCard>["provider"]

interface ProviderGridProps {
  searchParams: {
    q?: string
    specialty?: string
    state?: string
    lga?: string
    type?: string
    minRating?: string
    verified?: string
    page?: string
  }
}

export async function ProviderGrid({ searchParams }: ProviderGridProps) {
  const page = parseInt(searchParams.page || "1")
  const limit = 12

  // Build where clause
  const where: Record<string, unknown> = {
    deletedAt: null,
    isAvailable: true,
    userId: { not: null },
  }

  if (searchParams.q) {
    where.OR = [
      { user: { name: { contains: searchParams.q, mode: "insensitive" } } },
      { practiceName: { contains: searchParams.q, mode: "insensitive" } },
    ]
  }

  if (searchParams.specialty) {
    // Support both specialty ID (UUID) and slug
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(searchParams.specialty)
    if (isUuid) {
      where.specialtyId = searchParams.specialty
    } else {
      where.specialty = { slug: searchParams.specialty }
    }
  }

  if (searchParams.state) {
    where.stateId = searchParams.state
  }

  if (searchParams.lga) {
    where.lgaId = searchParams.lga
  }

  if (searchParams.type) {
    where.practiceType = searchParams.type
  }

  if (searchParams.minRating) {
    where.averageRating = { gte: parseFloat(searchParams.minRating) }
  }

  if (searchParams.verified === "true") {
    where.isVerified = true
  }

  const skip = (page - 1) * limit

  const [providers, total] = await Promise.all([
    prisma.provider.findMany({
      where,
      select: {
        id: true,
        practiceName: true,
        practiceType: true,
        address: true,
        latitude: true,
        longitude: true,
        consultationFee: true,
        averageRating: true,
        totalReviews: true,
        isVerified: true,
        isAvailable: true,
        bio: true,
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

  const totalPages = Math.ceil(total / limit)

  // Build pagination URLs
  const createPageUrl = (pageNum: number) => {
    const params = new URLSearchParams()
    if (searchParams.q) params.set("q", searchParams.q)
    if (searchParams.specialty) params.set("specialty", searchParams.specialty)
    if (searchParams.state) params.set("state", searchParams.state)
    if (searchParams.lga) params.set("lga", searchParams.lga)
    if (searchParams.type) params.set("type", searchParams.type)
    if (searchParams.minRating) params.set("minRating", searchParams.minRating)
    if (searchParams.verified) params.set("verified", searchParams.verified)
    params.set("page", pageNum.toString())
    return `/providers?${params.toString()}`
  }

  if (providers.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground mb-4">
          No providers found matching your criteria.
        </p>
        <Button asChild variant="outline">
          <Link href="/providers">Clear filters</Link>
        </Button>
      </div>
    )
  }

  // Narrow to claimed providers — query filters userId: { not: null } but Prisma
  // doesn't propagate that narrowing to types, so do it explicitly here.
  type ClaimedProvider = (typeof providers)[number] & {
    user: NonNullable<(typeof providers)[number]["user"]>
  }
  const claimedProviders = providers.filter(
    (p): p is ClaimedProvider => p.user !== null
  )

  // Transform providers for map view (convert Decimal to number)
  const mapProviders = claimedProviders.map((p) => ({
    id: p.id,
    practiceName: p.practiceName,
    address: p.address,
    latitude: p.latitude,
    longitude: p.longitude,
    consultationFee: Number(p.consultationFee),
    averageRating: p.averageRating,
    isVerified: p.isVerified,
    user: p.user,
    specialty: p.specialty,
  }))

  return (
    <ProviderViewToggle providers={mapProviders} total={total}>
      {/* Provider grid */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {claimedProviders.map((provider) => (
          <ProviderCard key={provider.id} provider={provider} />
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-8">
          <Button
            variant="outline"
            size="sm"
            asChild
            disabled={page <= 1}
          >
            <Link href={page > 1 ? createPageUrl(page - 1) : "#"}>
              <ChevronLeft className="h-4 w-4 mr-1" />
              Previous
            </Link>
          </Button>

          <div className="flex items-center gap-1">
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum: number
              if (totalPages <= 5) {
                pageNum = i + 1
              } else if (page <= 3) {
                pageNum = i + 1
              } else if (page >= totalPages - 2) {
                pageNum = totalPages - 4 + i
              } else {
                pageNum = page - 2 + i
              }

              return (
                <Button
                  key={pageNum}
                  variant={pageNum === page ? "default" : "outline"}
                  size="sm"
                  asChild
                  className="w-9"
                >
                  <Link href={createPageUrl(pageNum)}>{pageNum}</Link>
                </Button>
              )
            })}
          </div>

          <Button
            variant="outline"
            size="sm"
            asChild
            disabled={page >= totalPages}
          >
            <Link href={page < totalPages ? createPageUrl(page + 1) : "#"}>
              Next
              <ChevronRight className="h-4 w-4 ml-1" />
            </Link>
          </Button>
        </div>
      )}
    </ProviderViewToggle>
  )
}
