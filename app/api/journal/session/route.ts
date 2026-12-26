import type { NextRequest } from "next/server"
import { json } from "@/lib/journal/api"
import { endSession, passwordMatches, startSession } from "@/lib/journal/auth"

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  if (!passwordMatches(body?.password)) {
    await new Promise((resolve) => setTimeout(resolve, 500))
    return json({ error: "That's not it." }, 401)
  }
  await startSession()
  return json({ ok: true })
}

export async function DELETE() {
  await endSession()
  return json({ ok: true })
}
