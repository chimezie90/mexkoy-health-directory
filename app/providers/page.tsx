import { Suspense } from "react"
import { Header } from "@/components/layout/Header"
import { Footer } from "@/components/layout/Footer"
import { ProviderSearchFilters } from "@/components/providers/ProviderSearchFilters"
import { ProviderGrid } from "@/components/providers/ProviderGrid"
import { ProviderGridSkeleton } from "@/components/providers/ProviderGridSkeleton"
import { prisma } from "@/lib/db"

interface ProvidersPageProps {
  searchParams: Promise<{
    q?: string
    specialty?: string
    state?: string
    lga?: string
    type?: string
    minRating?: string
    verified?: string
    page?: string
  }>
}

async function getFilterData() {
  const [specialties, states] = await Promise.all([
    prisma.specialty.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
    prisma.nigerianState.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, code: true },
    }),
  ])
  return { specialties, states }
}

export default async function ProvidersPage({ searchParams }: ProvidersPageProps) {
  const params = await searchParams
  const { specialties, states } = await getFilterData()

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 py-8">
        <div className="container max-w-7xl mx-auto px-4">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Find Healthcare Providers</h1>
            <p className="text-muted-foreground">
              Search and filter from thousands of verified healthcare providers
              across Nigeria
            </p>
          </div>

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Filters Sidebar */}
            <aside className="lg:w-64 shrink-0">
              <ProviderSearchFilters
                specialties={specialties}
                states={states}
                currentFilters={{
                  q: params.q,
                  specialty: params.specialty,
                  state: params.state,
                  lga: params.lga,
                  type: params.type,
                  minRating: params.minRating,
                  verified: params.verified,
                }}
              />
            </aside>

            {/* Provider Grid */}
            <div className="flex-1">
              <Suspense fallback={<ProviderGridSkeleton />}>
                <ProviderGrid searchParams={params} />
              </Suspense>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
