import { notFound } from "next/navigation"
import { cache } from "react"
import { Metadata } from "next"
import Link from "next/link"
import { Header } from "@/components/layout/Header"
import { Footer } from "@/components/layout/Footer"
import { prisma } from "@/lib/db"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  MapPin,
  Phone,
  Globe,
  Clock,
  Building2,
  Star,
  ChevronLeft,
  Mail,
  CheckCircle2,
  Bed,
} from "lucide-react"
import { HospitalMap } from "@/components/hospitals/HospitalMap"

const getHospital = cache(async (id: string) => {
  return prisma.hospital.findUnique({
    where: { id, deletedAt: null },
    include: {
      state: { select: { name: true, code: true } },
      lga: { select: { name: true } },
    },
  })
})

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const hospital = await getHospital(id)

  if (!hospital) {
    return { title: "Hospital Not Found" }
  }

  return {
    title: `${hospital.name} | Mexkoy Health`,
    description:
      hospital.description ||
      `${formatHospitalType(hospital.type)} in ${hospital.state.name}, Nigeria. Accredited for nursing internship.`,
  }
}

export default async function HospitalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const hospital = await getHospital(id)

  if (!hospital) {
    notFound()
  }

  const location = [hospital.address, hospital.lga?.name, hospital.state.name]
    .filter(Boolean)
    .join(", ")

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 py-8">
        <div className="container max-w-6xl mx-auto px-4">
          {/* Back Link */}
          <Link
            href="/hospitals"
            className="inline-flex items-center text-sm text-muted-foreground hover:text-primary mb-6"
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Back to Hospitals
          </Link>

          {/* Header */}
          <div className="mb-8">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <Badge variant="secondary">{formatHospitalType(hospital.type)}</Badge>
                  {hospital.isVerified && (
                    <Badge variant="default" className="gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      Verified
                    </Badge>
                  )}
                  {hospital.accreditedFor.map((acc) => (
                    <Badge key={acc} variant="outline" className="text-xs">
                      {acc.replace(/_/g, " ")}
                    </Badge>
                  ))}
                </div>
                <h1 className="text-3xl font-bold mb-2">{hospital.name}</h1>
                <p className="text-muted-foreground flex items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0" />
                  {location}
                </p>
              </div>

              {hospital.averageRating > 0 && (
                <div className="text-left md:text-right">
                  <div className="flex items-center gap-1 text-2xl font-bold">
                    <Star className="h-6 w-6 fill-yellow-400 text-yellow-400" />
                    {hospital.averageRating.toFixed(1)}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {hospital.totalReviews} review{hospital.totalReviews !== 1 ? "s" : ""}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Content Grid */}
          <div className="grid md:grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="md:col-span-2 space-y-6">
              {/* About */}
              {hospital.description && (
                <Card>
                  <CardHeader>
                    <CardTitle>About</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">{hospital.description}</p>
                  </CardContent>
                </Card>
              )}

              {/* Services */}
              {hospital.services.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Services</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {hospital.services.map((service) => (
                        <Badge key={service} variant="secondary">
                          {service}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Departments */}
              {hospital.departments.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Departments</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {hospital.departments.map((dept) => (
                        <Badge key={dept} variant="outline">
                          {dept}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Photos */}
              {hospital.photos.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Photos</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {hospital.photos.map((photo, i) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={i}
                          src={photo}
                          alt={`${hospital.name} photo ${i + 1}`}
                          className="rounded-lg object-cover aspect-video w-full"
                        />
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Map */}
              {hospital.latitude && hospital.longitude && (
                <Card>
                  <CardHeader>
                    <CardTitle>Location</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[300px] rounded-lg overflow-hidden">
                      <HospitalMap
                        hospitals={[
                          {
                            id: hospital.id,
                            name: hospital.name,
                            latitude: hospital.latitude,
                            longitude: hospital.longitude,
                            type: hospital.type,
                          },
                        ]}
                        center={[hospital.latitude, hospital.longitude]}
                        zoom={15}
                      />
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-4">
              {/* Quick Info */}
              <Card>
                <CardHeader>
                  <CardTitle>Quick Info</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Building2 className="h-5 w-5 text-muted-foreground" />
                    <span>{formatHospitalType(hospital.type)}</span>
                  </div>
                  {hospital.bedCount && (
                    <div className="flex items-center gap-3">
                      <Bed className="h-5 w-5 text-muted-foreground" />
                      <span>{hospital.bedCount} beds</span>
                    </div>
                  )}
                  {hospital.accreditationBody && (
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="h-5 w-5 text-muted-foreground" />
                      <span>Accredited by {hospital.accreditationBody}</span>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Contact */}
              <Card>
                <CardHeader>
                  <CardTitle>Contact</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-start gap-3">
                    <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <span className="text-sm">{location}</span>
                  </div>
                  {hospital.phone && (
                    <div className="flex items-center gap-3">
                      <Phone className="h-5 w-5 text-muted-foreground" />
                      <a
                        href={`tel:${hospital.phone}`}
                        className="text-sm text-primary hover:underline"
                      >
                        {hospital.phone}
                      </a>
                    </div>
                  )}
                  {hospital.email && (
                    <div className="flex items-center gap-3">
                      <Mail className="h-5 w-5 text-muted-foreground" />
                      <a
                        href={`mailto:${hospital.email}`}
                        className="text-sm text-primary hover:underline"
                      >
                        {hospital.email}
                      </a>
                    </div>
                  )}
                  {hospital.website && (
                    <div className="flex items-center gap-3">
                      <Globe className="h-5 w-5 text-muted-foreground" />
                      <a
                        href={hospital.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-primary hover:underline truncate"
                      >
                        {hospital.website.replace(/^https?:\/\//, "")}
                      </a>
                    </div>
                  )}
                  {hospital.operatingHours && (
                    <div className="flex items-start gap-3">
                      <Clock className="h-5 w-5 text-muted-foreground mt-0.5" />
                      <div className="text-sm space-y-1">
                        {Object.entries(hospital.operatingHours as Record<string, string>).map(
                          ([day, hours]) => (
                            <div key={day} className="flex justify-between gap-4">
                              <span className="capitalize text-muted-foreground">{day}:</span>
                              <span>{hours}</span>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* CTA */}
              <Card className="bg-primary/5 border-primary/20">
                <CardContent className="pt-6">
                  <p className="text-sm text-muted-foreground mb-4">
                    Need to visit this hospital? Contact them directly or use our AI Doctor to
                    check your symptoms first.
                  </p>
                  <div className="space-y-2">
                    {hospital.phone && (
                      <Button asChild className="w-full">
                        <a href={`tel:${hospital.phone}`}>
                          <Phone className="h-4 w-4 mr-2" />
                          Call Hospital
                        </a>
                      </Button>
                    )}
                    <Button asChild variant="outline" className="w-full">
                      <Link href="/ai-doctor">Check Symptoms First</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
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
