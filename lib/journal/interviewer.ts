import { SchemaType, type ResponseSchema } from "@google/generative-ai"
import { askForJson } from "@/lib/gemini"
import type { Answer, Published, Review } from "./types"
import type { Entry } from "./store"

const strings: ResponseSchema = { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } }

const QUESTION_STYLE = `Each question is one short, casual sentence, the way a curious friend would text it. Ask one thing at a time. No greetings, no compliments, no yes/no questions. Speak to Shota as "you".`

const FALLBACK_QUESTIONS = [
  ["What did you do today?", "What's something you learned today?", "What was the best part of the day?"],
  ["What did you get done today?", "What's been on your mind lately?", "What are you looking forward to?"],
  ["How did today go?", "What was harder than you expected today?", "Who or what made the day better?"],
]

const clean = (value: unknown): string => (typeof value === "string" ? value.trim() : "")
const cleanList = (value: unknown): string[] =>
  Array.isArray(value) ? value.map(clean).filter(Boolean) : []

export async function pickQuestions(
  date: string,
  recent: { date: string; entries: Entry[] }[],
  known: Published
): Promise<string[]> {
  try {
    const result = (await askForJson(
      `You interview Shota Ruo for a daily voice journal that teaches a chatbot about Shota. Write exactly 3 questions for today.
1. What Shota did or what happened today.
2. A follow-up on something specific from the recent entries. If there are none, ask what Shota learned today.
3. Something a visitor to Shota's site might ask that the known facts don't answer yet: opinions, taste, how a project started, life outside work, and so on.
Never repeat a question from the recent entries. ${QUESTION_STYLE}`,
      { today: date, recentEntries: recent, knownFacts: known.facts.slice(-150).map((f) => f.text) },
      { type: SchemaType.OBJECT, properties: { questions: strings }, required: ["questions"] },
      1
    )) as { questions?: unknown }
    const questions = cleanList(result.questions).slice(0, 3)
    if (questions.length === 3) return questions
  } catch (error) {
    console.error("Using stock journal questions:", error)
  }
  return FALLBACK_QUESTIONS[Number(date.slice(-2)) % FALLBACK_QUESTIONS.length]
}

export async function pickFollowUp(answers: Answer[]): Promise<string | null> {
  try {
    const result = (await askForJson(
      `You interview Shota Ruo for a daily voice journal. Read today's answers and write one follow-up about the most interesting thing Shota mentioned but didn't explain: why, how, or how it felt. ${QUESTION_STYLE}`,
      { answers },
      {
        type: SchemaType.OBJECT,
        properties: { question: { type: SchemaType.STRING } },
        required: ["question"],
      },
      0.9
    )) as { question?: unknown }
    return clean(result.question) || null
  } catch (error) {
    console.error("Skipping the follow-up:", error)
    return null
  }
}

export async function sortEntry(date: string, answers: Answer[]): Promise<Review> {
  const result = (await askForJson(
    `You prepare Shota Ruo's spoken journal for a PUBLIC chatbot that speaks as Shota. The answers were dictated, so expect filler words, false starts and misheard words. Return three lists.

facts: things worth knowing about Shota, one per line. Third person, plain, understandable without the journal, with dates instead of "today" or "yesterday". Only what Shota actually said: never guess, never add. Skip trivia nobody would ask about. An empty list is fine.

voice: Shota's answers, cleaned up as examples of how Shota talks. Remove stutters, filler, false starts and profanity, and fix obvious dictation mistakes and punctuation. Otherwise keep Shota's own words, word order, slang and rhythm. Do not make it smoother, more formal or more upbeat. If an answer is long, keep the best part word for word. Rewrite the question so it makes sense to a stranger. Skip answers that say little.

leftOut: a few words on each thing you kept out of the other two lists because it shouldn't be public. Leave out: private details about other people, including full names of friends and family; health, money, relationships and conflicts; addresses, contact details, travel plans before they happen; passwords; and anything an employer or client would treat as confidential. When unsure, leave it out.`,
    { date, answers },
    {
      type: SchemaType.OBJECT,
      properties: {
        facts: strings,
        voice: {
          type: SchemaType.ARRAY,
          items: {
            type: SchemaType.OBJECT,
            properties: { question: { type: SchemaType.STRING }, answer: { type: SchemaType.STRING } },
            required: ["question", "answer"],
          },
        },
        leftOut: strings,
      },
      required: ["facts", "voice", "leftOut"],
    },
    0.2
  )) as Record<string, unknown>

  const voice = Array.isArray(result.voice) ? result.voice : []
  return {
    facts: cleanList(result.facts),
    voice: voice
      .map((v) => ({ question: clean(v?.question), answer: clean(v?.answer) }))
      .filter((v) => v.question && v.answer),
    leftOut: cleanList(result.leftOut),
  }
}
