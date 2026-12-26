"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import {
  answeredTurns,
  chatTitle,
  loadSessions,
  saveSessions,
  type ChatSession,
  type Message,
} from "@/lib/chat"

type Status = "idle" | "waiting" | "streaming"

const FALLBACK_ERROR = "I couldn't get an answer. Try again."

export function useChat() {
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [loaded, setLoaded] = useState(false)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [status, setStatus] = useState<Status>("idle")
  const [busyId, setBusyId] = useState<string | null>(null)
  const [failure, setFailure] = useState<{ id: string; message: string } | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  // Saved chats only exist in the browser, so they load after hydration.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSessions(loadSessions())
    setLoaded(true)
  }, [])

  // Skip the write on every streamed chunk; the finished answer is saved.
  useEffect(() => {
    if (loaded && status !== "streaming") saveSessions(sessions)
  }, [sessions, loaded, status])

  const setMessages = useCallback((id: string, messages: Message[]) => {
    setSessions((prev) => prev.map((s) => (s.id === id ? { ...s, messages } : s)))
  }, [])

  const run = useCallback(
    async (id: string, question: string, before: Message[]) => {
      const asked: Message[] = [...before, { role: "user", content: question }]
      const controller = new AbortController()
      abortRef.current = controller
      setMessages(id, asked)
      setFailure(null)
      setBusyId(id)
      setStatus("waiting")

      let answer = ""
      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: question, history: answeredTurns(before) }),
          signal: controller.signal,
        })

        if (!response.ok || !response.body) {
          const data = await response.json().catch(() => null)
          throw new Error(typeof data?.error === "string" ? data.error : FALLBACK_ERROR)
        }

        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          answer += decoder.decode(value, { stream: true })
          if (!answer) continue
          setStatus("streaming")
          setMessages(id, [...asked, { role: "assistant", content: answer }])
        }
        if (!answer.trim()) throw new Error(FALLBACK_ERROR)
      } catch (error) {
        if (controller.signal.aborted) {
          if (!answer) setFailure({ id, message: "Stopped before I answered." })
        } else {
          console.error("Chat error:", error)
          // A dropped connection surfaces as a TypeError with browser-speak in it.
          const message =
            error instanceof Error && !(error instanceof TypeError) ? error.message : FALLBACK_ERROR
          setFailure({ id, message: answer ? "The answer got cut off." : message })
        }
      } finally {
        abortRef.current = null
        setStatus("idle")
        setBusyId(null)
      }
    },
    [setMessages]
  )

  const active = sessions.find((s) => s.id === activeId) ?? null
  const messages = active?.messages ?? []
  const busy = status !== "idle"

  const ask = (text: string) => {
    const question = text.trim()
    if (!question || busy) return
    const id = active?.id ?? crypto.randomUUID()
    if (!active) {
      setSessions((prev) => [{ id, title: chatTitle(question), messages: [] }, ...prev])
      setActiveId(id)
    }
    run(id, question, messages)
  }

  const retry = () => {
    if (!active || busy) return
    const last = messages.findLastIndex((m) => m.role === "user")
    if (last >= 0) run(active.id, messages[last].content, messages.slice(0, last))
  }

  const remove = (id: string) => {
    if (id === busyId) abortRef.current?.abort()
    setSessions((prev) => prev.filter((s) => s.id !== id))
    if (id === activeId) setActiveId(null)
  }

  return {
    sessions,
    activeId,
    messages,
    busy,
    status: busyId === activeId ? status : ("idle" as Status),
    error: failure && failure.id === activeId ? failure.message : null,
    ask,
    retry,
    remove,
    stop: () => abortRef.current?.abort(),
    open: setActiveId,
    startNew: () => setActiveId(null),
  }
}
