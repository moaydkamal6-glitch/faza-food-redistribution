import type { Metadata } from "next"
import { Cairo, Inter } from "next/font/google"
import "./globals.css"
import { LanguageProvider } from "@/lib/i18n"
import { AuthProvider } from "@/lib/auth-context"
import { Navbar } from "@/components/layout/Navbar"
import { AnnouncementBanner } from "@/components/layout/AnnouncementBanner"
import { AppToaster } from "@/components/ui/app-toaster"

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-cairo",
})

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
})

export const metadata: Metadata = {
  title: "فزعة | Faz'a — منصة إنقاذ وتوزيع فائض الطعام في الأردن",
  description:
    "منصة أردنية تربط المطاعم والمخابز والأسواق بالجمعيات الخيرية لإيصال فائض الطعام الطازج بأمان وكرامة.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} ${inter.variable}`}>
      <body className="min-h-screen bg-white text-slate-900 antialiased">
        <LanguageProvider>
          <AuthProvider>
            <Navbar />
            <AnnouncementBanner />
            <main>{children}</main>
            <AppToaster />
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  )
}