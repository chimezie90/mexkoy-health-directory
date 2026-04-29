import { notFound } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { cache } from "react"
import { Header } from "@/components/layout/Header"
import { Footer } from "@/components/layout/Footer"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { prisma } from "@/lib/db"
import {
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  Mail,
  Star,
  Calendar,
} from "lucide-react"
import { ReviewList } from "@/components/reviews/ReviewList"
import { ReviewForm } from "@/components/reviews/ReviewForm"
import { SuggestUpdateButton } from "@/components/crowdsource/SuggestUpdateButton"
import { auth } from "@/lib/auth"

interface ProviderPageProps {
  params: Promise<{ id: string }>
}

// Use React cache to deduplicate queries between generateMetadata and page component
const getProvider = cache(async (id: string) => {
  return prisma.provider.findFirst({
    where: { id, deletedAt: null, userId: { not: null } },
    include: {
      user: {
        select: {
          name: true,
          email: true,
          image: true,
          phone: true,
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
  })
})

export async function generateMetadata({ params }: ProviderPageProps) {
  const { id } = await params
  const provider = await getProvider(id)

  if (!provider) {
    return { title: "Provider Not Found" }
  }

  const name = provider.practiceName || provider.user?.name || "Healthcare Provider"

  return {
    title: `${name} - Healthcare Provider`,
    description: provider.bio || `Find information about ${name} on Mexkoy Health Directory`,
  }
}

export default async function ProviderPage({ params }: ProviderPageProps) {
  const { id } = await params
  const [provider, session] = await Promise.all([
    getProvider(id),
    auth(),
  ])

  if (!provider) {
    notFound()
  }

  const displayName = provider.practiceName || provider.user?.name || "Unknown Provider"
  const location = [provider.address, provider.lga?.name, provider.state?.name]
    .filter(Boolean)
    .join(", ")

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 py-8">
        <div className="container max-w-6xl mx-auto px-4">
          {/* Back link */}
          <Link
            href="/providers"
            className="text-sm text-muted-foreground hover:text-foreground mb-6 inline-block"
          >
            &larr; Back to providers
          </Link>

          {/* Provider Header */}
          <div className="flex flex-col md:flex-row gap-6 mb-8">
            {/* Avatar */}
            <div className="relative h-32 w-32 shrink-0">
              {provider.user?.image ? (
                <Image
                  src={provider.user?.image}
                  alt={displayName}
                  fill
                  className="rounded-xl object-cover"
                  priority
                />
              ) : (
                <div className="h-32 w-32 rounded-xl bg-primary/10 flex items-center justify-center text-4xl font-semibold text-primary">
                  {displayName.charAt(0).toUpperCase()}
                </div>
              )}
              {provider.isVerified && (
                <div className="absolute -bottom-2 -right-2 bg-white rounded-full p-1 shadow">
                  <CheckCircle2 className="h-6 w-6 text-blue-500" />
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1">
              <div className="flex flex-wrap items-start gap-4 mb-2">
                <h1 className="text-3xl font-bold">{displayName}</h1>
                {provider.isVerified && (
                  <Badge className="bg-blue-500 hover:bg-blue-600">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    Verified
                  </Badge>
                )}
              </div>

              {provider.specialty && (
                <p className="text-lg text-muted-foreground mb-2">
                  {provider.specialty.name}
                </p>
              )}

              {/* Rating */}
              <div className="flex items-center gap-2 mb-4">
                <div className="flex items-center">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-5 w-5 ${
                        i < Math.round(provider.averageRating)
                          ? "fill-yellow-400 text-yellow-400"
                          : "text-gray-300"
                      }`}
                    />
                  ))}
                </div>
                <span className="font-semibold">{provider.averageRating.toFixed(1)}</span>
                <span className="text-muted-foreground">
                  ({provider.totalReviews} reviews)
                </span>
              </div>

              {/* Quick actions */}
              <div className="flex flex-wrap gap-3">
                {provider.user?.phone && (
                  <Button asChild>
                    <a href={`tel:${provider.user?.phone}`}>
                      <Phone className="h-4 w-4 mr-2" />
                      Call Now
                    </a>
                  </Button>
                )}
                <Button variant="outline">
                  <Calendar className="h-4 w-4 mr-2" />
                  Book Appointment
                </Button>
                <SuggestUpdateButton providerId={provider.id} />
              </div>
            </div>
          </div>

          {/* Content Tabs */}
          <Tabs defaultValue="about" className="space-y-6">
            <TabsList>
              <TabsTrigger value="about">About</TabsTrigger>
              <TabsTrigger value="reviews">
                Reviews ({provider.totalReviews})
              </TabsTrigger>
              <TabsTrigger value="contact">Contact</TabsTrigger>
            </TabsList>

            <TabsContent value="about" className="space-y-6">
              <div className="grid md:grid-cols-3 gap-6">
                {/* Main Info */}
                <div className="md:col-span-2 space-y-6">
                  {/* Bio */}
                  {provider.bio && (
                    <Card>
                      <CardHeader>
                        <CardTitle>About</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="whitespace-pre-wrap">{provider.bio}</p>
                      </CardContent>
                    </Card>
                  )}
                </div>

                {/* Sidebar */}
                <div className="space-y-6">
                  {/* Practice Info */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Practice Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-start gap-3">
                        <MapPin className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
                        <div>
                          <p className="font-medium">Location</p>
                          <p className="text-sm text-muted-foreground">
                            {location || "Not specified"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <Clock className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
                        <div>
                          <p className="font-medium">Practice Type</p>
                          <p className="text-sm text-muted-foreground">
                            {formatPracticeType(provider.practiceType)}
                          </p>
                        </div>
                      </div>

                      {provider.consultationFee && (
                        <div className="flex items-start gap-3">
                          <span className="text-muted-foreground shrink-0 mt-0.5 font-bold">
                            &#8358;
                          </span>
                          <div>
                            <p className="font-medium">Consultation Fee</p>
                            <p className="text-sm text-muted-foreground">
                              &#8358;{Number(provider.consultationFee).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* License Info */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Verification</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground">
                        MDCN License: {provider.licenseNumber}
                      </p>
                      {provider.isVerified && (
                        <Badge variant="outline" className="mt-2">
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          Verified Provider
                        </Badge>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="reviews" className="space-y-6">
              {session?.user && <ReviewForm providerId={provider.id} />}
              {!session?.user && (
                <Card>
                  <CardContent className="py-6 text-center">
                    <p className="text-muted-foreground mb-4">
                      Sign in to leave a review
                    </p>
                    <Button asChild>
                      <Link href="/auth/signin">Sign In</Link>
                    </Button>
                  </CardContent>
                </Card>
              )}
              <ReviewList providerId={provider.id} />
            </TabsContent>

            <TabsContent value="contact" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Contact Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {provider.user?.phone && (
                    <div className="flex items-center gap-3">
                      <Phone className="h-5 w-5 text-muted-foreground" />
                      <a
                        href={`tel:${provider.user?.phone}`}
                        className="hover:text-primary"
                      >
                        {provider.user?.phone}
                      </a>
                    </div>
                  )}

                  {provider.user?.email && (
                    <div className="flex items-center gap-3">
                      <Mail className="h-5 w-5 text-muted-foreground" />
                      <a
                        href={`mailto:${provider.user?.email}`}
                        className="hover:text-primary"
                      >
                        {provider.user?.email}
                      </a>
                    </div>
                  )}

                  {location && (
                    <div className="flex items-start gap-3">
                      <MapPin className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
                      <p>{location}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>

      <Footer />
    </div>
  )
}

function formatPracticeType(type: string): string {
  const types: Record<string, string> = {
    INDIVIDUAL: "Individual Practice",
    CLINIC: "Clinic",
    HOSPITAL: "Hospital",
    DIAGNOSTIC_CENTER: "Diagnostic Center",
    PHARMACY: "Pharmacy",
    TELEHEALTH: "Telehealth",
    PRIVATE_PRACTICE: "Private Practice",
  }
  return types[type] || type
}
