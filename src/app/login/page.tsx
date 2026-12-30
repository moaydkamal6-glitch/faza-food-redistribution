"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, ArrowRight, Leaf, Loader2, ShieldCheck } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { useLanguage } from "@/lib/i18n"
import { loginSchema } from "@/lib/schemas"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export default function LoginPage() {
  const { login } = useAuth()
  const { t, isRTL } = useLanguage()
  const router = useRouter()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const parsed = loginSchema.safeParse({ email, password })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || t.auth.genericError)
      return
    }

    setIsSubmitting(true)
    const result = await login(parsed.data.email, parsed.data.password)
    setIsSubmitting(false)

    if (result.error) {
      setError(result.error)
      return
    }

    const target = result.role ? `/${result.role}/dashboard` : "/"
    router.push(target)
    router.refresh()
  }

  return (
    <section className="min-h-[calc(100vh-4.25rem)] jordan-pattern px-4 py-12 flex items-center justify-center">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl shadow-emerald-950/5 p-7 sm:p-9 border border-emerald-100">
        <div className="flex flex-col items-center text-center mb-7">
          <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-emerald-800 to-emerald-950 text-white flex items-center justify-center mb-3 shadow-sm">
            <Leaf className="h-6 w-6 text-amber-300" />
          </div>
          <span className="text-xs font-semibold text-[#9F1239] bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200/70 mb-2">
            {t.brand.jordanBadge}
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {t.auth.welcomeBack}
          </h1>
          <p className="text-sm text-slate-500 mt-1">{t.auth.loginSubtitle}</p>
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              {t.auth.email}
            </label>
            <Input
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.auth.emailPlaceholder}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              {t.auth.password}
            </label>
            <Input
              type="password"
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-emerald-800 hover:bg-emerald-900 text-white h-11 mt-1 font-semibold"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 me-2 animate-spin" />
                {t.auth.signingIn}
              </>
            ) : (
              <>
                {t.auth.signInBtn}
                <ArrowIcon className="ms-2 h-4 w-4" />
              </>
            )}
          </Button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-center gap-1.5 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />
          <span>{t.auth.securityNote}</span>
        </div>

        <p className="text-center text-sm text-slate-500 mt-4">
          {t.auth.noAccount}{" "}
          <Link
            href="/register"
            className="font-semibold text-emerald-800 hover:underline"
          >
            {t.auth.createOne}
          </Link>
        </p>
      </div>
    </section>
  )
}
