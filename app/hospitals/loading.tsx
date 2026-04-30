import { Header } from "@/components/layout/Header"
import { Footer } from "@/components/layout/Footer"
import { HospitalGridSkeleton } from "@/components/hospitals/HospitalGridSkeleton"
import { Skeleton } from "@/components/ui/skeleton"

export default function HospitalsLoading() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 py-8">
        <div className="container max-w-7xl mx-auto px-4">
          <div className="mb-8">
            <Skeleton className="h-9 w-48 mb-2" />
            <Skeleton className="h-5 w-72" />
          </div>

          <div className="flex flex-col lg:flex-row gap-8">
            <aside className="lg:w-64 shrink-0">
              <div className="space-y-6 p-4 border rounded-lg">
                <Skeleton className="h-6 w-16" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-10 w-full" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-10 w-full" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-12" />
                  <Skeleton className="h-10 w-full" />
                </div>
                <Skeleton className="h-10 w-full" />
              </div>
            </aside>

            <div className="flex-1">
              <HospitalGridSkeleton />
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
