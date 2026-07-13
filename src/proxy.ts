import { NextResponse, type NextRequest } from 'next/server'
import { updateSession } from '@/utils/supabase/middleware'

// Next.js 16: "middleware" file has been renamed to "proxy".
// The exported function must also be named "proxy" (not "middleware").
export async function proxy(request: NextRequest) {
  try {
    return await updateSession(request)
  } catch (error) {
    // If Supabase is unreachable (network error / DNS failure), allow the
    // request to continue. Individual pages handle unauthenticated state.
    console.warn('[proxy] updateSession error, passing through:', error)
    return NextResponse.next({ request })
  }
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
