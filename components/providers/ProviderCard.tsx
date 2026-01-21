import Link from "next/link"
import Image from "next/image"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { CheckCircle2, MapPin, Star } from "lucide-react"

interface ProviderCardProps {
  provider: {
    id: string
    practiceName: string | null
    practiceType: string
    bio: string | null
    address: string | null
    isVerified: boolean
    averageRating: number
    totalReviews: number
    user: {
      name: string | null
      image: string | null
    }
    specialty: {
      name: string
      slug: string
    } | null
    state: {
      name: string
      code: string
    } | null
    lga: {
      name: string
    } | null
  }
}

export function ProviderCard({ provider }: ProviderCardProps) {
  const displayName = provider.practiceName || provider.user.name || "Unknown Provider"
  const location = [provider.lga?.name, provider.state?.name]
    .filter(Boolean)
    .join(", ")

  return (
    <Link href={`/providers/${provider.id}`}>
      <Card className="h-full hover:shadow-md transition-shadow cursor-pointer">
        <CardContent className="pt-6">
          <div className="flex gap-4">
            {/* Avatar */}
            <div className="relative h-16 w-16 shrink-0">
              {provider.user.image ? (
                <Image
                  src={provider.user.image}
                  alt={displayName}
                  fill
                  className="rounded-full object-cover"
                />
              ) : (
                <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center text-xl font-semibold text-primary">
                  {displayName.charAt(0).toUpperCase()}
                </div>
              )}
              {provider.isVerified && (
                <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5">
                  <CheckCircle2 className="h-5 w-5 text-blue-500" />
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold truncate">{displayName}</h3>
              {provider.specialty && (
                <p className="text-sm text-muted-foreground">
                  {provider.specialty.name}
                </p>
              )}
              {location && (
                <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                  <MapPin className="h-3 w-3" />
                  <span className="truncate">{location}</span>
                </p>
              )}
            </div>
          </div>

          {/* Bio snippet */}
          {provider.bio && (
            <p className="mt-4 text-sm text-muted-foreground line-clamp-2">
              {provider.bio}
            </p>
          )}
        </CardContent>

        <CardFooter className="pt-0 flex items-center justify-between">
          {/* Rating */}
          <div className="flex items-center gap-1">
            <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
            <span className="font-medium">{provider.averageRating.toFixed(1)}</span>
            <span className="text-sm text-muted-foreground">
              ({provider.totalReviews})
            </span>
          </div>

          {/* Practice Type Badge */}
          <Badge variant="secondary" className="text-xs">
            {formatPracticeType(provider.practiceType)}
          </Badge>
        </CardFooter>
      </Card>
    </Link>
  )
}

function formatPracticeType(type: string): string {
  const types: Record<string, string> = {
    INDIVIDUAL: "Individual",
    CLINIC: "Clinic",
    HOSPITAL: "Hospital",
    DIAGNOSTIC_CENTER: "Diagnostic",
    PHARMACY: "Pharmacy",
    TELEHEALTH: "Telehealth",
  }
  return types[type] || type
}
