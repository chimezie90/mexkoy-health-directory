import type { Metadata } from "next"
import { Plus_Jakarta_Sans, Inter } from "next/font/google"
import { SessionProvider } from "next-auth/react"
import { auth } from "@/lib/auth"
import "./globals.css"

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
})

const inter = Inter({
  variable: "--font-body",
  subsets: ["latin"],
  display: "swap",
})

export const metadata: Metadata = {
  title: {
    default: "Mexkoy Health Directory - Find Healthcare Providers in Nigeria",
    template: "%s | Mexkoy Health",
  },
  description:
    "Find trusted healthcare providers across Nigeria. Search doctors, read reviews, and get AI-powered health guidance. Your health, our priority.",
  keywords: [
    "healthcare",
    "Nigeria",
    "doctors",
    "hospitals",
    "clinics",
    "medical",
    "health directory",
    "find doctor",
    "Lagos doctors",
    "Nigerian healthcare",
  ],
  authors: [{ name: "Mexkoy Health" }],
  openGraph: {
    type: "website",
    locale: "en_NG",
    siteName: "Mexkoy Health Directory",
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const session = await auth()

  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${plusJakarta.variable} ${inter.variable} font-sans antialiased min-h-screen bg-background`}
      >
        <SessionProvider session={session}>{children}</SessionProvider>
      </body>
    </html>
  )
}
