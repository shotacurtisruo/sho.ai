import type { Answer, Published } from "./types"

/* The journal is a set of JSON files in a private GitHub repo:
     entries/2026/2026-12-26.json   everything said that day, word for word
     published.json                 only what was approved for the chatbot     */

const REPO = process.env.JOURNAL_REPO || "shotacurtisruo/sho-journal"
const PUBLISHED = "published.json"
const CACHE_MS = 60_000
const CHAT_WAIT_MS = 2_500

export interface Entry {
  id: string
  savedAt: string
  answers: Answer[]
}

interface Day {
  date: string
  entries: Entry[]
}

const emptyPublished = (): Published => ({ facts: [], voice: [] })

async function github(path: string, init: RequestInit = {}): Promise<Response> {
  const token = process.env.JOURNAL_GITHUB_TOKEN
  if (!token) throw new Error("JOURNAL_GITHUB_TOKEN is not configured")
  return fetch(`https://api.github.com/repos/${REPO}/contents/${path}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "sho.ai",
    },
  })
}

function failure(action: string, response: Response): Error {
  const hint =
    response.status === 401
      ? "the GitHub token has expired or is wrong"
      : response.status === 403 || response.status === 404
        ? "the GitHub token can't reach the journal repo"
        : `GitHub answered ${response.status}`
  return new Error(`Couldn't ${action}: ${hint}.`)
}

async function read<T>(path: string): Promise<{ data: T; sha: string } | null> {
  const response = await github(path)
  if (response.status === 404) return null
  if (!response.ok) throw failure("read the journal", response)
  const file = await response.json()
  return { data: JSON.parse(Buffer.from(file.content, "base64").toString("utf8")), sha: file.sha }
}

/* Read, change, write back. If something else wrote in between, start over from
   the new version so neither change is lost. */
async function update<T>(path: string, empty: T, message: string, change: (data: T) => T): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const current = await read<T>(path)
    const next = change(current?.data ?? empty)
    const response = await github(path, {
      method: "PUT",
      body: JSON.stringify({
        message,
        content: Buffer.from(JSON.stringify(next, null, 2) + "\n").toString("base64"),
        ...(current && { sha: current.sha }),
      }),
    })
    if (response.ok) return next
    const conflict = response.status === 409 || response.status === 422
    if (!conflict || attempt >= 3) throw failure("save to the journal", response)
  }
}

const dayPath = (date: string) => `entries/${date.slice(0, 4)}/${date}.json`

export async function saveEntry(date: string, id: string, answers: Answer[]) {
  await update<Day>(dayPath(date), { date, entries: [] }, `Journal ${date}`, (day) => ({
    ...day,
    // Saving the same entry again replaces it, so a retry never doubles it up.
    entries: [
      ...day.entries.filter((e) => e.id !== id),
      { id, savedAt: new Date().toISOString(), answers },
    ],
  }))
}

export async function recentDays(year: string, count: number): Promise<Day[]> {
  const response = await github(`entries/${year}`)
  if (response.status === 404) return []
  if (!response.ok) throw failure("read the journal", response)
  const files: { name: string }[] = await response.json()
  const dates = files
    .filter((f) => f.name.endsWith(".json"))
    .map((f) => f.name.slice(0, -5))
    .sort()
    .slice(-count)
  const days = await Promise.all(dates.map((date) => read<Day>(dayPath(date))))
  return days.flatMap((d) => (d ? [d.data] : []))
}

export async function getPublished(): Promise<Published> {
  return (await read<Published>(PUBLISHED))?.data ?? emptyPublished()
}

export async function publish(date: string, id: string, facts: string[], voice: Answer[]) {
  const fromThisEntry = (item: { id: string }) => item.id.startsWith(`${id}-`)
  cache = null
  return update(PUBLISHED, emptyPublished(), `Publish ${date}`, (all) => ({
    facts: [
      ...all.facts.filter((f) => !fromThisEntry(f)),
      ...facts.map((text, i) => ({ id: `${id}-f${i}`, date, text })),
    ],
    voice: [
      ...all.voice.filter((v) => !fromThisEntry(v)),
      ...voice.map((v, i) => ({ id: `${id}-v${i}`, date, question: v.question, answer: v.answer })),
    ],
  }))
}

export async function unpublish(id: string) {
  cache = null
  return update(PUBLISHED, emptyPublished(), "Remove a published line", (all) => ({
    facts: all.facts.filter((f) => f.id !== id),
    voice: all.voice.filter((v) => v.id !== id),
  }))
}

let cache: { at: number; data: Published } | null = null

/* For the public chatbot: a minute old at most, and never a reason for it to
   fail. If GitHub is down it uses the last copy, or goes without. */
export async function getPublishedForChat(): Promise<Published> {
  if (!process.env.JOURNAL_GITHUB_TOKEN) return emptyPublished()
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.data
  try {
    const tooSlow = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("GitHub is slow")), CHAT_WAIT_MS)
    )
    cache = { at: Date.now(), data: await Promise.race([getPublished(), tooSlow]) }
  } catch (error) {
    console.error("Journal unavailable to the chatbot:", error)
    cache = { at: Date.now(), data: cache?.data ?? emptyPublished() }
  }
  return cache.data
}
