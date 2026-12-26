import { BadRequest, journalRoute, readAnswers, readDate, readId } from "@/lib/journal/api"
import { sortEntry } from "@/lib/journal/interviewer"
import { saveEntry } from "@/lib/journal/store"

export const maxDuration = 60

export const POST = journalRoute(async (body) => {
  const date = readDate(body.date)
  const id = readId(body.id)
  const answers = readAnswers(body.answers)
  if (!answers.length) throw new BadRequest("There's nothing to save yet.")
  // Save first: whatever happens to the AI step, the words are safe.
  await saveEntry(date, id, answers)
  return { review: await sortEntry(date, answers) }
})
