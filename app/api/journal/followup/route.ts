import { journalRoute, readAnswers } from "@/lib/journal/api"
import { pickFollowUp } from "@/lib/journal/interviewer"

export const maxDuration = 60

export const POST = journalRoute(async (body) => {
  const answers = readAnswers(body.answers)
  return { question: answers.length ? await pickFollowUp(answers) : null }
})
