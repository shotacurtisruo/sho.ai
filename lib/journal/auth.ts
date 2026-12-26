import { createHash, createHmac, timingSafeEqual } from "crypto"
import { cookies } from "next/headers"

const COOKIE = "sho-journal"
const SESSION_DAYS = 90
const MIN_PASSWORD_LENGTH = 12

/* The login limiter lives in memory, so a short password could still be guessed.
   One that is too short counts as not set. */
function password(): string | null {
  const value = process.env.JOURNAL_PASSWORD ?? ""
  return value.length >= MIN_PASSWORD_LENGTH ? value : null
}

export function missingSettings(): string[] {
  const missing: string[] = []
  if (!password()) missing.push(`JOURNAL_PASSWORD (at least ${MIN_PASSWORD_LENGTH} characters)`)
  if (!process.env.JOURNAL_GITHUB_TOKEN) missing.push("JOURNAL_GITHUB_TOKEN")
  if (!process.env.GEMINI_API_KEY) missing.push("GEMINI_API_KEY")
  return missing
}

const digest = (text: string) => createHash("sha256").update(text).digest()

function sign(expires: number, secret: string): string {
  return createHmac("sha256", `sho-journal:${secret}`).update(String(expires)).digest("hex")
}

export function passwordMatches(attempt: unknown): boolean {
  const secret = password()
  return !!secret && typeof attempt === "string" && timingSafeEqual(digest(attempt), digest(secret))
}

export async function startSession() {
  const secret = password()
  if (!secret) throw new Error("JOURNAL_PASSWORD is not configured")
  const maxAge = SESSION_DAYS * 24 * 60 * 60
  const expires = Date.now() + maxAge * 1000
  const jar = await cookies()
  jar.set(COOKIE, `${expires}.${sign(expires, secret)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge,
  })
}

export async function endSession() {
  const jar = await cookies()
  jar.delete(COOKIE)
}

/* Changing JOURNAL_PASSWORD signs every device out. */
export async function isSignedIn(): Promise<boolean> {
  const secret = password()
  const value = (await cookies()).get(COOKIE)?.value
  if (!secret || !value) return false
  const [expires, signature] = value.split(".")
  if (!signature || !(Number(expires) > Date.now())) return false
  return timingSafeEqual(digest(signature), digest(sign(Number(expires), secret)))
}
