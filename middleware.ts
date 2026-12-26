import { NextRequest, NextResponse } from "next/server"

interface RateLimitEntry {
  count: number
  reset: number
}

const store = new Map<string, RateLimitEntry>()

const WINDOW_MS = 60_000  // 1 minute
// Requests per IP per window. Password guesses get fewer.
const LIMITS: Record<string, number> = {
  "/api/chat": 10,
  "/api/journal/session": 5,
}

export function middleware(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    request.headers.get("x-real-ip") ??
    "unknown"

  const path = request.nextUrl.pathname
  const key = `${path} ${ip}`
  const now = Date.now()
  const entry = store.get(key)

  if (!entry || now > entry.reset) {
    store.set(key, { count: 1, reset: now + WINDOW_MS })
    return NextResponse.next()
  }

  if (entry.count >= (LIMITS[path] ?? 10)) {
    const retryAfter = Math.ceil((entry.reset - now) / 1000)
    return NextResponse.json(
      { error: `Too many requests. Try again in ${retryAfter} seconds.` },
      { status: 429, headers: { "Retry-After": String(retryAfter) } }
    )
  }

  entry.count++
  return NextResponse.next()
}

export const config = {
  matcher: ["/api/chat", "/api/journal/session"],
}
