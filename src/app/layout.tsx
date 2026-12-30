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
     <body className="min-h-screen flex flex-col bg-white text-slate-900 antialiased">
        <LanguageProvider>
          <AuthProvider>
            <Navbar />
            <AnnouncementBanner />
            <main className="flex-1">{children}</main>
            <footer className="border-t bg-white py-5 text-center text-sm text-slate-500">
              <div className="container mx-auto px-4 flex flex-col items-center gap-1">
                <p>© 2027 فريق فزعة | Faz&apos;a Team. جميع الحقوق محفوظة.</p>
                <p>
                  للتواصل:{" "}
                  <a
                    href="mailto:faza.jo.contact@gmail.com"
                    className="underline hover:text-emerald-700"
                  >
                    faza.jo.contact@gmail.com
                  </a>
                </p>
              </div>
            </footer>
            <AppToaster />
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  )
}