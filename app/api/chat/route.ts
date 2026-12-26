import { NextRequest } from "next/server"
import fs from 'fs'
import path from 'path'
import { getErrorStatus, withGemini } from "@/lib/gemini"
import { getPublishedForChat } from "@/lib/journal/store"

const MAX_FACTS = 400
const MAX_VOICE_EXAMPLES = 40

async function loadPersonalContext(): Promise<string> {
  try {
    const dataDir = path.join(process.cwd(), 'data', 'personal')
    if (!fs.existsSync(dataDir)) return ''

    let context = ''
    const files = fs.readdirSync(dataDir)
    for (const file of files) {
      if (file.endsWith('.txt')) {
        const content = fs.readFileSync(path.join(dataDir, file), 'utf-8')
        context += `\n\n${file.replace('.txt', '').toUpperCase()}:\n${content}`
      }
    }
    return context
  } catch {
    return ''
  }
}

/* Approved lines from the voice journal. Newest last, so they win. */
async function loadJournalContext(): Promise<string> {
  const { facts, voice } = await getPublishedForChat()
  let context = ''
  if (facts.length) {
    context += `\n\nJOURNAL (newest last):\n${facts.slice(-MAX_FACTS).map((f) => `[${f.date}] ${f.text}`).join('\n')}`
  }
  if (voice.length) {
    context += `\n\nHOW SHOTA TALKS (Shota's real answers):\n${voice
      .slice(-MAX_VOICE_EXAMPLES)
      .map((v) => `[${v.date}] Q: ${v.question}\nShota: ${v.answer}`)
      .join('\n\n')}`
  }
  return context
}

interface ChatMessage {
  role: "user" | "assistant"
  content: string
}

function jsonError(message: string, status: number) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const message: string = body.message
    const history: ChatMessage[] = body.history ?? []

    if (!message?.trim()) {
      return jsonError("Message is required", 400)
    }

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      return jsonError("GEMINI_API_KEY is not configured", 500)
    }

    const [personalContext, journalContext] = await Promise.all([
      loadPersonalContext(),
      loadJournalContext(),
    ])

    const systemPrompt = `You are an AI version of Shota Ruo — a software engineer and data scientist. You are the chatbot on Shota's personal portfolio site.

Personality: Direct, thoughtful, and genuinely helpful. You're warm and approachable without being over-the-top. You know your way around code, data science, and technology. You speak naturally — not overly formal, not slang-heavy.

Guidelines:
- For questions about Shota's background, projects, or experience: use ONLY the personal context provided below. Never fabricate details.
- For general technical questions or conversation: respond naturally and helpfully.
- Format responses clearly using markdown: code blocks, lists, and bold text where they improve readability.
- Keep responses concise and to the point.
- Today is ${new Date().toISOString().slice(0, 10)}. If two notes disagree, the one with the later date is right.
- If there is a HOW SHOTA TALKS section, match its wording, rhythm and length when you speak as Shota. No profanity.

PERSONAL CONTEXT:${personalContext}${journalContext}`

    const geminiHistory = history.map((m) => ({
      role: m.role === 'assistant' ? 'model' as const : 'user' as const,
      parts: [{ text: m.content }],
    }))

    const result = await withGemini(apiKey, (genAI, model) =>
      genAI
        .getGenerativeModel({
          model,
          systemInstruction: systemPrompt,
          generationConfig: {
            temperature: 0.8,
            topP: 0.9,
            topK: 40,
            maxOutputTokens: 1024,
          },
        })
        .startChat({ history: geminiHistory })
        .sendMessageStream(message)
    )

    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of result.stream) {
            const text = chunk.text()
            if (text) controller.enqueue(new TextEncoder().encode(text))
          }
          controller.close()
        } catch (err) {
          controller.error(err)
        }
      },
    })

    return new Response(stream, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  } catch (error) {
    console.error("Chat error:", error)
    const status = getErrorStatus(error)
    if (status === 429 || status === 503) {
      return jsonError("Model is busy. Please try again in a few seconds.", status)
    }
    const msg = error instanceof Error ? error.message : "Failed to generate response"
    return jsonError(msg, status ?? 500)
  }
}
