export interface Message {
  role: "user" | "assistant"
  content: string
}

export interface ChatSession {
  id: string
  title: string
  messages: Message[]
}

const STORAGE_KEY = "sho-ai-sessions"
const TITLE_LENGTH = 60

export function chatTitle(content: string): string {
  const line = content.trim().replace(/\s+/g, " ")
  return line.length > TITLE_LENGTH ? `${line.slice(0, TITLE_LENGTH).trimEnd()}…` : line
}

/* Only answered questions go back to the model. A question whose answer failed
   would otherwise leave two user turns in a row. */
export function answeredTurns(messages: Message[]): Message[] {
  return messages.filter(
    (m, i) => m.content && (m.role === "assistant" || messages[i + 1]?.role === "assistant")
  )
}

export function loadSessions(): ChatSession[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]")
    if (!Array.isArray(parsed)) return []
    return parsed.filter((s) => s?.id && Array.isArray(s.messages) && s.messages.length > 0)
  } catch {
    return []
  }
}

export function saveSessions(sessions: ChatSession[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions))
  } catch {
    // Storage is full or blocked: the chat still works, it just isn't remembered.
  }
}
