import { prisma } from "@/lib/db"
import { HospitalCard } from "./HospitalCard"
import { HospitalPagination } from "./HospitalPagination"
import { Prisma } from "@prisma/client"

interface HospitalGridProps {
  searchParams: {
    q?: string
    type?: string
    state?: string
    page?: string
  }
}

const ITEMS_PER_PAGE = 12

export async function HospitalGrid({ searchParams }: HospitalGridProps) {
  const page = Number(searchParams.page) || 1

  const where: Prisma.HospitalWhereInput = {
    isActive: true,
    deletedAt: null,
  }

  if (searchParams.q) {
    where.OR = [
      { name: { contains: searchParams.q, mode: "insensitive" } },
      { address: { contains: searchParams.q, mode: "insensitive" } },
    ]
  }

  if (searchParams.type && searchParams.type !== "all") {
    where.type = searchParams.type as Prisma.EnumHospitalTypeFilter
  }

  if (searchParams.state && searchParams.state !== "all") {
    where.stateId = searchParams.state
  }

  const [hospitals, total] = await Promise.all([
    prisma.hospital.findMany({
      where,
      include: {
        state: { select: { name: true, code: true } },
        lga: { select: { name: true } },
      },
      orderBy: [
        { isVerified: "desc" },
        { averageRating: "desc" },
        { name: "asc" },
      ],
      skip: (page - 1) * ITEMS_PER_PAGE,
      take: ITEMS_PER_PAGE,
    }),
    prisma.hospital.count({ where }),
  ])

  const totalPages = Math.ceil(total / ITEMS_PER_PAGE)

  if (hospitals.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">No hospitals found matching your criteria.</p>
        <p className="text-sm text-muted-foreground mt-2">
          Try adjusting your filters or search query.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Showing {(page - 1) * ITEMS_PER_PAGE + 1}-
          {Math.min(page * ITEMS_PER_PAGE, total)} of {total} hospitals
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {hospitals.map((hospital) => (
          <HospitalCard key={hospital.id} hospital={hospital} />
        ))}
      </div>

      {totalPages > 1 && (
        <HospitalPagination
          currentPage={page}
          totalPages={totalPages}
          searchParams={searchParams}
        />
      )}
    </div>
  )
}
