"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { LayoutGrid, Map } from "lucide-react"
import dynamic from "next/dynamic"

// Dynamically import the map component to avoid SSR issues
const ProviderMap = dynamic(
  () => import("./ProviderMap").then((mod) => mod.ProviderMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-[500px] bg-muted rounded-lg flex items-center justify-center">
        <p className="text-muted-foreground">Loading map...</p>
      </div>
    ),
  }
)

interface Provider {
  id: string
  practiceName: string | null
  address: string
  latitude: number | null
  longitude: number | null
  consultationFee: number
  averageRating: number
  isVerified: boolean
  user: {
    name: string
  }
  specialty: {
    name: string
  }
}

interface ProviderViewToggleProps {
  providers: Provider[]
  children: React.ReactNode
  total: number
}

export function ProviderViewToggle({ providers, children, total }: ProviderViewToggleProps) {
  const [view, setView] = useState<"list" | "map">("list")
  const router = useRouter()

  const handleProviderClick = (providerId: string) => {
    router.push(`/providers/${providerId}`)
  }

  const providersWithLocation = providers.filter((p) => p.latitude && p.longitude).length

  return (
    <div>
      {/* View Toggle Header */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-muted-foreground">
          Showing {providers.length} of {total} providers
          {view === "map" && providersWithLocation < providers.length && (
            <span className="text-xs ml-2">
              ({providersWithLocation} with location data)
            </span>
          )}
        </p>
        <div className="flex gap-1 bg-muted rounded-lg p-1">
          <Button
            variant={view === "list" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setView("list")}
            className="h-8 px-3"
          >
            <LayoutGrid className="h-4 w-4 mr-2" />
            List
          </Button>
          <Button
            variant={view === "map" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setView("map")}
            className="h-8 px-3"
          >
            <Map className="h-4 w-4 mr-2" />
            Map
          </Button>
        </div>
      </div>

      {/* Content */}
      {view === "list" ? (
        children
      ) : (
        <ProviderMap providers={providers} onProviderClick={handleProviderClick} />
      )}
    </div>
  )
}
