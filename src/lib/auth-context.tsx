"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Role, User } from "@/types"

interface RegisterInput {
  name: string
  email: string
  password: string
  role: "provider" | "charity"
  organisation: string
}

interface AuthContextValue {
  user: User | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<{ error?: string; role?: Role }>
  register: (
    input: RegisterInput
  ) => Promise<{ error?: string; needsEmailConfirmation?: boolean; role?: Role }>
  logout: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  isLoading: true,
  login: async () => ({}),
  register: async () => ({}),
  logout: async () => {},
  refreshProfile: async () => {},
})

export const useAuth = () => useContext(AuthContext)

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const supabase = useMemo(() => createClient(), [])
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const fetchProfile = useCallback(
    async (userId: string): Promise<{ profile: User | null; error?: string }> => {
      const { data, error } = await supabase
        .from("profiles")
        .select(
          "id, name, email, role, organisation, is_verified, is_suspended, created_at"
        )
        .eq("id", userId)
        .single()

      if (error) {
        console.error("Profile fetch error:", error)
        return {
          profile: null,
          error: `${error.code || "DB_ERR"}: ${error.message}`,
        }
      }

      if (!data) return { profile: null, error: "Profile not found." }

      if (data.is_suspended) {
        await supabase.auth.signOut()
        return {
          profile: null,
          error:
            "تم تجميد هذا الحساب من قبل الإدارة. يرجى التواصل مع الدعم الفني. / This account has been suspended by administration.",
        }
      }

      return {
        profile: {
          id: data.id,
          name: data.name,
          email: data.email,
          role: data.role as Role,
          organisation: data.organisation,
          isVerified: data.is_verified,
          isSuspended: Boolean(data.is_suspended),
          createdAt: data.created_at,
        },
      }
    },
    [supabase]
  )

  const refreshProfile = useCallback(async () => {
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser()

    if (!authUser) {
      setUser(null)
      return
    }

    const { profile } = await fetchProfile(authUser.id)
    setUser(profile)
  }, [supabase, fetchProfile])

  useEffect(() => {
    let active = true

    const init = async () => {
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser()

      if (active) {
        if (authUser) {
          const { profile } = await fetchProfile(authUser.id)
          if (active) setUser(profile)
        } else {
          setUser(null)
        }
        setIsLoading(false)
      }
    }

    init()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!active) return
      if (session?.user) {
        const { profile } = await fetchProfile(session.user.id)
        if (active) setUser(profile)
      } else {
        setUser(null)
      }
      setIsLoading(false)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [supabase, fetchProfile])

  const login = async (
    email: string,
    password: string
  ): Promise<{ error?: string; role?: Role }> => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })

    if (error || !data.user) {
      return { error: error?.message || "Invalid login credentials" }
    }

    const { profile, error: profileError } = await fetchProfile(data.user.id)
    if (!profile) {
      return {
        error: profileError || "Profile not found. Please contact support.",
      }
    }

    setUser(profile)
    return { role: profile.role }
  }

  const register = async (
    input: RegisterInput
  ): Promise<{ error?: string; needsEmailConfirmation?: boolean; role?: Role }> => {
    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim().toLowerCase(),
      password: input.password,
      options: {
        data: {
          name: input.name.trim(),
          role: input.role,
          organisation: input.organisation.trim(),
        },
      },
    })

    if (error) {
      return { error: error.message }
    }

    if (!data.session || !data.user) {
      return { needsEmailConfirmation: true }
    }

    const { profile } = await fetchProfile(data.user.id)
    if (profile) {
      setUser(profile)
      return { role: profile.role }
    }

    return { role: input.role as Role }
  }

  const logout = async () => {
    await supabase.auth.signOut()
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{ user, isLoading, login, register, logout, refreshProfile }}
    >
      {children}
    </AuthContext.Provider>
  )
}