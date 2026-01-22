import { Suspense } from "react"
import { Metadata } from "next"
import { Header } from "@/components/layout/Header"
import { Footer } from "@/components/layout/Footer"
import { HospitalFilters } from "@/components/hospitals/HospitalFilters"
import { HospitalGrid } from "@/components/hospitals/HospitalGrid"
import { HospitalGridSkeleton } from "@/components/hospitals/HospitalGridSkeleton"
import { prisma } from "@/lib/db"

export const metadata: Metadata = {
  title: "Find Hospitals | Mexkoy Health",
  description:
    "Browse accredited hospitals across Nigeria. Find teaching hospitals, federal medical centres, specialist hospitals, and more.",
}

interface HospitalsPageProps {
  searchParams: Promise<{
    q?: string
    type?: string
    state?: string
    page?: string
  }>
}

async function getFilterData() {
  const [types, states, totalCount] = await Promise.all([
    prisma.hospital.groupBy({
      by: ["type"],
      _count: true,
      where: { isActive: true, deletedAt: null },
      orderBy: { _count: { type: "desc" } },
    }),
    prisma.nigerianState.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, code: true },
    }),
    prisma.hospital.count({ where: { isActive: true, deletedAt: null } }),
  ])
  return { types, states, totalCount }
}

export default async function HospitalsPage({ searchParams }: HospitalsPageProps) {
  const params = await searchParams
  const { types, states, totalCount } = await getFilterData()

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 py-8">
        <div className="container max-w-7xl mx-auto px-4">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Find Hospitals</h1>
            <p className="text-muted-foreground">
              Browse {totalCount} accredited hospitals across Nigeria
            </p>
          </div>

          <div className="flex flex-col lg:flex-row gap-8">
            <aside className="lg:w-64 shrink-0">
              <HospitalFilters
                types={types}
                states={states}
                currentFilters={{
                  q: params.q,
                  type: params.type,
                  state: params.state,
                }}
              />
            </aside>

            <div className="flex-1">
              <Suspense fallback={<HospitalGridSkeleton />}>
                <HospitalGrid searchParams={params} />
              </Suspense>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
