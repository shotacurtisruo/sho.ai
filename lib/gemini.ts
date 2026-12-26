import { GoogleGenerativeAI, type ResponseSchema } from "@google/generative-ai"

const MODEL_NAME = process.env.GEMINI_MODEL || "gemini-2.5-flash"
// Google's moving alias for its current Flash model, used if MODEL_NAME is retired.
const FALLBACK_MODEL = "gemini-flash-latest"
const RETRIABLE_STATUS_CODES = new Set([429, 500, 502, 503, 504])

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export function getErrorStatus(error: unknown): number | null {
  if (typeof error === "object" && error !== null && "status" in error) {
    const status = (error as { status?: unknown }).status
    if (typeof status === "number") return status
  }
  if (error instanceof Error) {
    const match = error.message.match(/\[(\d{3})\s/)
    if (match) return Number(match[1])
  }
  return null
}

/* Runs a Gemini call, retrying when Google is busy and switching models if the
   configured one has been retired. */
export async function withGemini<T>(
  apiKey: string,
  run: (genAI: GoogleGenerativeAI, model: string) => Promise<T>
): Promise<T> {
  const genAI = new GoogleGenerativeAI(apiKey)
  let modelName = MODEL_NAME
  for (let attempt = 0; ; attempt++) {
    try {
      return await run(genAI, modelName)
    } catch (error) {
      const status = getErrorStatus(error)
      if (attempt >= 2 || status === null) throw error
      if (status === 404 && modelName !== FALLBACK_MODEL) {
        console.warn(`${modelName} is not available, using ${FALLBACK_MODEL}`)
        modelName = FALLBACK_MODEL
      } else if (RETRIABLE_STATUS_CODES.has(status)) {
        await sleep(500 * (attempt + 1))
      } else {
        throw error
      }
    }
  }
}

export async function askForJson(
  instructions: string,
  input: unknown,
  schema: ResponseSchema,
  temperature: number
): Promise<unknown> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured")
  return withGemini(apiKey, async (genAI, model) => {
    const result = await genAI
      .getGenerativeModel({
        model,
        systemInstruction: instructions,
        generationConfig: {
          temperature,
          responseMimeType: "application/json",
          responseSchema: schema,
        },
      })
      .generateContent(JSON.stringify(input))
    return JSON.parse(result.response.text())
  })
}
