"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { BadgeCheck, Globe, LayoutDashboard, Leaf, LogOut } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { useLanguage } from "@/lib/i18n"
import { Role } from "@/types"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

const roleBadgeStyles: Record<Role, string> = {
  [Role.Provider]: "bg-emerald-100 text-emerald-800 border-emerald-200",
  [Role.Charity]: "bg-amber-100 text-amber-800 border-amber-200",
  [Role.Admin]: "bg-slate-800 text-white border-slate-700",
}

export const Navbar = () => {
  const { user, logout } = useAuth()
  const { t, toggleLocale } = useLanguage()
  const router = useRouter()

  const dashboardHref = user ? `/${user.role}/dashboard` : "/"

  const handleLogout = async () => {
    await logout()
    router.push("/")
    router.refresh()
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      {/* Subtle Jordanian Heritage Accent Bar */}
      <div className="h-1 w-full bg-gradient-to-r from-[#007A3D] via-[#9F1239] to-[#111827]" />

      <div className="max-w-6xl mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-emerald-800 to-emerald-950 text-white flex items-center justify-center shadow-xs ring-2 ring-[#9F1239]/15 transition-transform group-hover:scale-105">
            <Leaf className="h-5 w-5 text-amber-300" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-extrabold text-slate-900 leading-tight">
                {t.brand.name}
              </span>
              <span className="text-xs font-semibold text-[#9F1239] bg-rose-50 px-1.5 py-0.5 rounded-md border border-rose-200/60">
                {t.brand.latin}
              </span>
            </div>
            <span className="text-[11px] text-slate-500 leading-tight hidden sm:block">
              {t.brand.tagline}
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Language Switcher */}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={toggleLocale}
            className="text-slate-600 hover:text-emerald-800 hover:bg-emerald-50 font-semibold px-2.5"
          >
            <Globe className="h-4 w-4 me-1.5 text-emerald-700" />
            {t.nav.switchLang}
          </Button>

          {user ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push(dashboardHref)}
                className="text-slate-700 hover:text-emerald-800 hover:bg-emerald-50"
              >
                <LayoutDashboard className="h-4 w-4 sm:me-1.5" />
                <span className="hidden sm:inline">{t.nav.dashboard}</span>
              </Button>

              <div className="hidden md:flex items-center gap-2 ps-2.5 border-s border-slate-200">
                <span className="text-sm font-semibold text-slate-800 max-w-[150px] truncate flex items-center gap-1">
                  {user.organisation || user.name}
                  {user.isVerified && (
                    <BadgeCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                  )}
                </span>
                <Badge className={`text-xs ${roleBadgeStyles[user.role]}`}>
                  {t.nav.roles[user.role]}
                </Badge>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="border-slate-200 text-slate-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200"
              >
                <LogOut className="h-4 w-4 sm:me-1.5" />
                <span className="hidden sm:inline">{t.nav.logout}</span>
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push("/login")}
                className="text-slate-700 hover:text-emerald-800"
              >
                {t.nav.signIn}
              </Button>
              <Button
                size="sm"
                onClick={() => router.push("/register")}
                className="bg-emerald-800 hover:bg-emerald-900 text-white shadow-xs"
              >
                {t.nav.getStarted}
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}