import Link from "next/link"
import { Header } from "@/components/layout/Header"
import { Footer } from "@/components/layout/Footer"
import { Button } from "@/components/ui/button"
import { Building2 } from "lucide-react"

export default function HospitalNotFound() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 py-8">
        <div className="container max-w-6xl mx-auto px-4">
          <div className="text-center py-12">
            <Building2 className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h1 className="text-2xl font-bold mb-2">Hospital Not Found</h1>
            <p className="text-muted-foreground mb-6">
              The hospital you are looking for does not exist or has been removed.
            </p>
            <Button asChild>
              <Link href="/hospitals">Browse All Hospitals</Link>
            </Button>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
