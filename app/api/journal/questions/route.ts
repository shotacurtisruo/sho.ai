import { journalRoute, readDate } from "@/lib/journal/api"
import { pickQuestions } from "@/lib/journal/interviewer"
import { getPublished, recentDays } from "@/lib/journal/store"

export const maxDuration = 60

export const POST = journalRoute(async (body) => {
  const date = readDate(body.date)
  const [recent, known] = await Promise.all([recentDays(date.slice(0, 4), 5), getPublished()])
  return { questions: await pickQuestions(date, recent, known) }
})
