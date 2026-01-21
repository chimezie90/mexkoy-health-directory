import Link from "next/link"
import { Header } from "@/components/layout/Header"
import { Footer } from "@/components/layout/Footer"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Search,
  MessageSquare,
  Shield,
  MapPin,
  Star,
  Users,
  CheckCircle2,
  ArrowRight,
} from "lucide-react"
import { prisma } from "@/lib/db"

async function getStats() {
  try {
    const [providerCount, stateCount, reviewCount] = await Promise.all([
      prisma.provider.count({ where: { deletedAt: null } }),
      prisma.nigerianState.count(),
      prisma.review.count({ where: { deletedAt: null } }),
    ])
    return { providerCount, stateCount, reviewCount }
  } catch {
    return { providerCount: 0, stateCount: 36, reviewCount: 0 }
  }
}

export default async function HomePage() {
  const stats = await getStats()

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative py-20 px-4 bg-gradient-to-br from-primary/5 via-background to-secondary/5">
          <div className="container max-w-6xl mx-auto text-center">
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-6">
              Find Trusted Healthcare
              <span className="text-primary block mt-2">Across Nigeria</span>
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
              Search doctors, read verified reviews, and get AI-powered health
              guidance. Your health, our priority.
            </p>

            {/* Search Box */}
            <form
              action="/providers"
              method="GET"
              className="max-w-2xl mx-auto flex gap-2"
            >
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  type="text"
                  name="q"
                  placeholder="Search doctors, specialists, hospitals..."
                  className="pl-10 h-12"
                />
              </div>
              <Button type="submit" size="lg">
                Search
              </Button>
            </form>

            <div className="flex flex-wrap justify-center gap-4 mt-6 text-sm text-muted-foreground">
              <Link href="/providers?specialty=cardiology" className="hover:text-primary">
                Cardiologist
              </Link>
              <Link href="/providers?specialty=dentistry" className="hover:text-primary">
                Dentist
              </Link>
              <Link href="/providers?specialty=dermatology" className="hover:text-primary">
                Dermatologist
              </Link>
              <Link href="/providers?specialty=pediatrics" className="hover:text-primary">
                Pediatrician
              </Link>
              <Link href="/providers?specialty=obstetrics" className="hover:text-primary">
                OB-GYN
              </Link>
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="py-12 border-y bg-muted/30">
          <div className="container max-w-6xl mx-auto">
            <div className="grid grid-cols-3 gap-8 text-center">
              <div>
                <div className="text-3xl font-bold text-primary">
                  {stats.providerCount.toLocaleString()}+
                </div>
                <div className="text-sm text-muted-foreground">
                  Healthcare Providers
                </div>
              </div>
              <div>
                <div className="text-3xl font-bold text-primary">
                  {stats.stateCount}
                </div>
                <div className="text-sm text-muted-foreground">
                  Nigerian States
                </div>
              </div>
              <div>
                <div className="text-3xl font-bold text-primary">
                  {stats.reviewCount.toLocaleString()}+
                </div>
                <div className="text-sm text-muted-foreground">
                  Verified Reviews
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-20 px-4">
          <div className="container max-w-6xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">
                Healthcare Made Simple
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Everything you need to find the right healthcare provider and
                manage your health journey
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              <div className="p-6 rounded-xl border bg-card hover:shadow-lg transition-shadow">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <Search className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Smart Search</h3>
                <p className="text-muted-foreground">
                  Find providers by specialty, location, ratings, and
                  availability. Filter by insurance acceptance and more.
                </p>
              </div>

              <div className="p-6 rounded-xl border bg-card hover:shadow-lg transition-shadow">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <MessageSquare className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-2">AI Health Guide</h3>
                <p className="text-muted-foreground">
                  Get instant health guidance from our AI assistant. Understand
                  symptoms and find the right specialist.
                </p>
              </div>

              <div className="p-6 rounded-xl border bg-card hover:shadow-lg transition-shadow">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <Users className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-2">
                  Community Verified
                </h3>
                <p className="text-muted-foreground">
                  Real reviews from real patients. Crowdsourced updates ensure
                  information stays accurate.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* AI Doctor CTA */}
        <section className="py-20 px-4 bg-primary text-primary-foreground">
          <div className="container max-w-6xl mx-auto">
            <div className="flex flex-col md:flex-row items-center gap-12">
              <div className="flex-1">
                <h2 className="text-3xl font-bold mb-4">
                  Talk to Our AI Health Guide
                </h2>
                <p className="text-primary-foreground/80 mb-6">
                  Describe your symptoms and get instant guidance. Our AI helps
                  you understand when to seek care and which specialist to see.
                </p>
                <ul className="space-y-2 mb-8">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5" />
                    <span>24/7 availability</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5" />
                    <span>Nigerian healthcare context</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5" />
                    <span>Privacy-first design</span>
                  </li>
                </ul>
                <Button
                  asChild
                  variant="secondary"
                  size="lg"
                  className="group"
                >
                  <Link href="/ai-doctor">
                    Start a Conversation
                    <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </Button>
              </div>
              <div className="flex-1 flex justify-center">
                <div className="w-64 h-64 rounded-full bg-primary-foreground/10 flex items-center justify-center">
                  <MessageSquare className="h-32 w-32 text-primary-foreground/50" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Trust Section */}
        <section className="py-20 px-4">
          <div className="container max-w-6xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold mb-4">Why Trust Mexkoy?</h2>
            </div>

            <div className="grid md:grid-cols-4 gap-6">
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
                  <Shield className="h-8 w-8 text-green-600" />
                </div>
                <h3 className="font-semibold mb-2">Verified Providers</h3>
                <p className="text-sm text-muted-foreground">
                  All providers are verified against MDCN records
                </p>
              </div>

              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-4">
                  <Star className="h-8 w-8 text-blue-600" />
                </div>
                <h3 className="font-semibold mb-2">Real Reviews</h3>
                <p className="text-sm text-muted-foreground">
                  Authentic patient experiences, not fake testimonials
                </p>
              </div>

              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-purple-100 flex items-center justify-center mx-auto mb-4">
                  <MapPin className="h-8 w-8 text-purple-600" />
                </div>
                <h3 className="font-semibold mb-2">Nationwide Coverage</h3>
                <p className="text-sm text-muted-foreground">
                  Providers across all 36 states and FCT
                </p>
              </div>

              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-orange-100 flex items-center justify-center mx-auto mb-4">
                  <Users className="h-8 w-8 text-orange-600" />
                </div>
                <h3 className="font-semibold mb-2">Community Powered</h3>
                <p className="text-sm text-muted-foreground">
                  Crowdsourced updates keep information current
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 px-4 bg-muted/50">
          <div className="container max-w-3xl mx-auto text-center">
            <h2 className="text-3xl font-bold mb-4">
              Ready to Find Your Doctor?
            </h2>
            <p className="text-muted-foreground mb-8">
              Join thousands of Nigerians finding trusted healthcare providers
              every day
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Button asChild size="lg">
                <Link href="/providers">Browse Providers</Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/auth/signup">Create Account</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
