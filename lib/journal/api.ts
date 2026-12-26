import type { NextRequest } from "next/server"
import { getErrorStatus } from "@/lib/gemini"
import { isSignedIn } from "./auth"
import type { Answer } from "./types"

export class BadRequest extends Error {}

export const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } })

type Body = Record<string, unknown>

/* Wraps a journal route: signed-in only, JSON in and out, readable errors. */
export function journalRoute(handle: (body: Body) => Promise<unknown>) {
  return async (request: NextRequest) => {
    if (!(await isSignedIn())) return json({ error: "You're signed out. Reload to sign in." }, 401)
    try {
      const body = request.method === "GET" ? {} : await request.json().catch(() => null)
      if (!body || typeof body !== "object") throw new BadRequest("That request wasn't readable.")
      return json(await handle(body as Body))
    } catch (error) {
      if (error instanceof BadRequest) return json({ error: error.message }, 400)
      console.error("Journal error:", error)
      const status = getErrorStatus(error)
      if (status === 429 || status === 503) {
        return json({ error: "Gemini is busy or out of free requests. Try again in a bit." }, 503)
      }
      const known = error instanceof Error && error.message.startsWith("Couldn't")
      return json({ error: known ? error.message : "Something went wrong on the server." }, 500)
    }
  }
}

export function readDate(value: unknown): string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || isNaN(Date.parse(value))) {
    throw new BadRequest("That date isn't valid.")
  }
  return value
}

export function readId(value: unknown): string {
  if (typeof value !== "string" || !/^[0-9a-f-]{36}$/.test(value)) {
    throw new BadRequest("That entry isn't valid.")
  }
  return value
}

export function readTexts(value: unknown, maxItems: number, maxLength: number): string[] {
  if (!Array.isArray(value) || value.length > maxItems) throw new BadRequest("That's too many items.")
  return value.map((text) => {
    if (typeof text !== "string" || text.length > maxLength) throw new BadRequest("One of those is too long.")
    return text.trim()
  }).filter(Boolean)
}

export function readAnswers(value: unknown): Answer[] {
  if (!Array.isArray(value) || value.length > 20) throw new BadRequest("Those answers aren't valid.")
  return value
    .map((item) => {
      const { question, answer } = item ?? {}
      if (typeof question !== "string" || typeof answer !== "string") {
        throw new BadRequest("Those answers aren't valid.")
      }
      if (question.length > 500 || answer.length > 20_000) throw new BadRequest("That answer is too long.")
      return { question: question.trim(), answer: answer.trim() }
    })
    .filter((a) => a.question && a.answer)
}
