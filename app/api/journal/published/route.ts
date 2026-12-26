import { BadRequest, journalRoute, readAnswers, readDate, readId, readTexts } from "@/lib/journal/api"
import { getPublished, publish, unpublish } from "@/lib/journal/store"

export const GET = journalRoute(getPublished)

export const POST = journalRoute((body) =>
  publish(readDate(body.date), readId(body.id), readTexts(body.facts, 50, 1000), readAnswers(body.voice))
)

export const DELETE = journalRoute((body) => {
  if (typeof body.id !== "string") throw new BadRequest("That line isn't valid.")
  return unpublish(body.id)
})
