import { Header } from "@/components/layout/Header"
import { Footer } from "@/components/layout/Footer"
import { AIDoctorChat } from "@/components/chat/AIDoctorChat"
import { AlertTriangle } from "lucide-react"

export const metadata = {
  title: "AI Health Guide",
  description:
    "Get instant health guidance from our AI assistant. Understand your symptoms and find the right healthcare provider.",
}

export default function AIDoctorPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 py-8">
        <div className="container max-w-4xl mx-auto px-4">
          {/* Disclaimer Banner */}
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
            <div className="flex gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium text-amber-800">Important Disclaimer</p>
                <p className="text-amber-700 mt-1">
                  This AI provides general health information only, not medical
                  diagnoses or treatment advice. Always consult a qualified
                  healthcare provider for proper medical care. In emergencies,
                  call 112 or go to your nearest hospital immediately.
                </p>
              </div>
            </div>
          </div>

          {/* Page Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-2">AI Health Guide</h1>
            <p className="text-muted-foreground">
              Describe your symptoms and get guidance on next steps
            </p>
          </div>

          {/* Chat Interface */}
          <AIDoctorChat />
        </div>
      </main>

      <Footer />
    </div>
  )
}
