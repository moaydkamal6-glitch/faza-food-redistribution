import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

const ROLE_DASHBOARDS: Record<string, string> = {
  provider: "/provider/dashboard",
  charity: "/charity/dashboard",
  admin: "/admin/dashboard",
}

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Always verify user directly with Supabase Auth server (never trust cookie alone)
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl
  const isProtectedRoute =
    pathname.startsWith("/provider") ||
    pathname.startsWith("/charity") ||
    pathname.startsWith("/admin")
  const isAuthRoute = pathname === "/login" || pathname === "/register"

  // Block unauthenticated access to any dashboard
  if (isProtectedRoute && !user) {
    const loginUrl = request.nextUrl.clone()
    loginUrl.pathname = "/login"
    return NextResponse.redirect(loginUrl)
  }

  // Enforce role-based access on server for logged-in users
  if (user && (isProtectedRoute || isAuthRoute)) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single()

    const role = profile?.role
    const homeDashboard = role ? ROLE_DASHBOARDS[role] : "/"

    if (isAuthRoute && role) {
      const redirectUrl = request.nextUrl.clone()
      redirectUrl.pathname = homeDashboard
      return NextResponse.redirect(redirectUrl)
    }

    if (isProtectedRoute) {
      const requiredRole = pathname.split("/")[1] // 'provider' | 'charity' | 'admin'
      if (!role || role !== requiredRole) {
        const redirectUrl = request.nextUrl.clone()
        redirectUrl.pathname = homeDashboard
        return NextResponse.redirect(redirectUrl)
      }
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}