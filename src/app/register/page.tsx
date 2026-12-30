"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HandHeart,
  Leaf,
  Loader2,
  ShieldCheck,
  Store,
} from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { useLanguage } from "@/lib/i18n"
import { registerSchema } from "@/lib/schemas"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export default function RegisterPage() {
  const { register } = useAuth()
  const { t, isRTL } = useLanguage()
  const router = useRouter()

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "provider" as "provider" | "charity",
    organisation: "",
  })
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [needsConfirmation, setNeedsConfirmation] = useState(false)

  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const parsed = registerSchema.safeParse(formData)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || t.auth.genericError)
      return
    }

    setIsSubmitting(true)
    const result = await register(parsed.data)
    setIsSubmitting(false)

    if (result.error) {
      const msg = result.error.toLowerCase()
      if (msg.includes("already registered") || msg.includes("exists")) {
        setError(t.auth.emailAlreadyUsed)
      } else {
        setError(result.error)
      }
      return
    }

    if (result.needsEmailConfirmation) {
      setNeedsConfirmation(true)
      return
    }

    const target = `/${result.role || parsed.data.role}/dashboard`
    router.push(target)
    router.refresh()
  }

  return (
    <section className="min-h-[calc(100vh-4.25rem)] jordan-pattern px-4 py-12 flex items-center justify-center">
      <div className="max-w-lg w-full bg-white rounded-2xl shadow-xl shadow-emerald-950/5 p-7 sm:p-9 border border-emerald-100">
        {needsConfirmation ? (
          <div className="text-center py-6 space-y-4">
            <div className="h-14 w-14 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center mx-auto">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">
              {t.auth.confirmEmailTitle}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed max-w-sm mx-auto">
              {t.auth.confirmEmailDesc}
            </p>
            <Button
              onClick={() => router.push("/login")}
              className="mt-4 bg-emerald-800 hover:bg-emerald-900 text-white"
            >
              {t.auth.signInBtn}
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-col items-center text-center mb-7">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-emerald-800 to-emerald-950 text-white flex items-center justify-center mb-3 shadow-sm">
                <Leaf className="h-6 w-6 text-amber-300" />
              </div>
              <span className="text-xs font-semibold text-[#9F1239] bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200/70 mb-2">
                {t.brand.jordanBadge}
              </span>
              <h1 className="text-2xl font-extrabold text-slate-900">
                {t.auth.createAccountTitle}
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                {t.auth.createAccountSubtitle}
              </p>
            </div>

            {error && (
              <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Role Cards (Only Provider or Charity — Admin strictly blocked) */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  {t.auth.accountType}
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({ ...prev, role: "provider" }))
                    }
                    className={`p-3.5 rounded-xl border-2 text-start transition-all cursor-pointer ${
                      formData.role === "provider"
                        ? "border-emerald-700 bg-emerald-50/70 shadow-xs"
                        : "border-slate-200 hover:border-slate-300 bg-white"
                    }`}
                  >
                    <Store
                      className={`h-5 w-5 mb-2 ${
                        formData.role === "provider"
                          ? "text-emerald-800"
                          : "text-slate-400"
                      }`}
                    />
                    <p className="text-sm font-bold text-slate-900">
                      {t.auth.providerLabel}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {t.auth.providerDesc}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({ ...prev, role: "charity" }))
                    }
                    className={`p-3.5 rounded-xl border-2 text-start transition-all cursor-pointer ${
                      formData.role === "charity"
                        ? "border-amber-600 bg-amber-50/70 shadow-xs"
                        : "border-slate-200 hover:border-slate-300 bg-white"
                    }`}
                  >
                    <HandHeart
                      className={`h-5 w-5 mb-2 ${
                        formData.role === "charity"
                          ? "text-amber-700"
                          : "text-slate-400"
                      }`}
                    />
                    <p className="text-sm font-bold text-slate-900">
                      {t.auth.charityLabel}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {t.auth.charityDesc}
                    </p>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  {t.auth.fullName}
                </label>
                <Input
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder={t.auth.fullNamePlaceholder}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  {t.auth.organisation}
                </label>
                <Input
                  value={formData.organisation}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      organisation: e.target.value,
                    }))
                  }
                  placeholder={t.auth.organisationPlaceholder}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                  {t.auth.email}
                </label>
                <Input
                  type="email"
                  dir="ltr"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, email: e.target.value }))
                  }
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
                  value={formData.password}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      password: e.target.value,
                    }))
                  }
                  placeholder={t.auth.passwordPlaceholder}
                  required
                />
                <p className="text-xs text-slate-500 mt-1">
                  {t.auth.passwordHint}
                </p>
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-emerald-800 hover:bg-emerald-900 text-white h-11 mt-2 font-semibold"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 me-2 animate-spin" />
                    {t.auth.creatingAccount}
                  </>
                ) : (
                  <>
                    {t.auth.createBtn}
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
              {t.auth.haveAccount}{" "}
              <Link
                href="/login"
                className="font-semibold text-emerald-800 hover:underline"
              >
                {t.auth.signInLink}
              </Link>
            </p>
          </>
        )}
      </div>
    </section>
  )
}