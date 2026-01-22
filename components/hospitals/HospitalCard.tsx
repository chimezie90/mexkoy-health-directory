import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { CheckCircle2, MapPin, Star, Building2 } from "lucide-react"

interface HospitalCardProps {
  hospital: {
    id: string
    name: string
    type: string
    address: string
    averageRating: number
    totalReviews: number
    isVerified: boolean
    photos: string[]
    state: { name: string }
    lga: { name: string } | null
  }
}

export function HospitalCard({ hospital }: HospitalCardProps) {
  const location = [hospital.lga?.name, hospital.state.name]
    .filter(Boolean)
    .join(", ")

  return (
    <Link href={`/hospitals/${hospital.id}`}>
      <Card className="h-full hover:shadow-md transition-shadow cursor-pointer overflow-hidden">
        {hospital.photos[0] ? (
          <div className="aspect-video relative bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={hospital.photos[0]}
              alt={hospital.name}
              className="object-cover w-full h-full"
            />
          </div>
        ) : (
          <div className="aspect-video relative bg-muted flex items-center justify-center">
            <Building2 className="h-12 w-12 text-muted-foreground/50" />
          </div>
        )}

        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-2 mb-2">
            <Badge variant="secondary" className="text-xs shrink-0">
              {formatHospitalType(hospital.type)}
            </Badge>
            {hospital.isVerified && (
              <Badge variant="default" className="text-xs shrink-0 gap-1">
                <CheckCircle2 className="h-3 w-3" />
                Verified
              </Badge>
            )}
          </div>

          <h3 className="font-semibold line-clamp-2 mb-1">{hospital.name}</h3>

          <p className="text-sm text-muted-foreground flex items-center gap-1 mb-2">
            <MapPin className="h-3 w-3 shrink-0" />
            <span className="truncate">{location}</span>
          </p>
        </CardContent>

        <CardFooter className="pt-0 px-4 pb-4">
          {hospital.averageRating > 0 ? (
            <div className="flex items-center gap-1 text-sm">
              <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
              <span className="font-medium">{hospital.averageRating.toFixed(1)}</span>
              <span className="text-muted-foreground">({hospital.totalReviews})</span>
            </div>
          ) : (
            <span className="text-sm text-muted-foreground">No reviews yet</span>
          )}
        </CardFooter>
      </Card>
    </Link>
  )
}

function formatHospitalType(type: string): string {
  const types: Record<string, string> = {
    TEACHING_HOSPITAL: "Teaching Hospital",
    FEDERAL_MEDICAL_CENTRE: "Federal Medical Centre",
    GENERAL_HOSPITAL: "General Hospital",
    SPECIALIST_HOSPITAL: "Specialist Hospital",
    MILITARY_HOSPITAL: "Military Hospital",
    DISTRICT_HOSPITAL: "District Hospital",
    PRIVATE_HOSPITAL: "Private Hospital",
  }
  return types[type] || type.replace(/_/g, " ")
}
