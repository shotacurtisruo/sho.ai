"use client"

import { useEffect, useRef, useState } from "react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import Portrait from "@/components/portrait"
import type { Message } from "@/lib/chat"

interface ConversationProps {
  messages: Message[]
  status: "idle" | "waiting" | "streaming"
  error: string | null
  onRetry: () => void
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1600)
    return () => clearTimeout(timer)
  }, [copied])

  return (
    <button
      type="button"
      onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true), () => {})}
      className="-ml-2 mt-2 min-h-9 cursor-pointer px-2 text-[14px] text-muted-foreground transition-colors hover:text-foreground"
    >
      <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
    </button>
  )
}

/* Short questions are set like headlines; long or multi-line ones stay readable. */
function Question({ text }: { text: string }) {
  const short = text.length <= 140 && !text.includes("\n")
  return (
    <h2
      className={
        short
          ? "font-serif text-[clamp(28px,4vw,38px)] italic leading-[1.12] tracking-[-0.01em] text-balance [overflow-wrap:anywhere]"
          : "whitespace-pre-wrap border-l border-input pl-4 text-[16px] leading-[1.65] [overflow-wrap:anywhere]"
      }
    >
      {text}
    </h2>
  )
}

function Answer({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-5 flex gap-4">
      <Portrait className="mt-0.5 h-9 w-9 rounded-full" sizes="36px" alt="" />
      <div className="min-w-0 flex-1 pt-1">{children}</div>
    </div>
  )
}

export default function Conversation({ messages, status, error, onRetry }: ConversationProps) {
  const scroller = useRef<HTMLElement>(null)
  const following = useRef(true)

  // Follow the answer down as it streams, unless the reader has scrolled up.
  useEffect(() => {
    const el = scroller.current
    if (el && (following.current || messages.at(-1)?.role === "user")) el.scrollTop = el.scrollHeight
  }, [messages, status, error])

  return (
    <main
      ref={scroller}
      onScroll={(e) => {
        const el = e.currentTarget
        following.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
      }}
      className="min-h-0 flex-1 overflow-y-auto"
    >
      <div className="mx-auto w-full max-w-[720px] px-5 pb-12 pt-8 sm:px-8">
        {messages.map((message, i) => {
          const last = i === messages.length - 1
          if (message.role === "user") {
            return (
              <div key={i} className={i > 0 ? "mt-10 border-t border-border pt-10" : ""}>
                <Question text={message.content} />
              </div>
            )
          }
          const streaming = last && status === "streaming"
          return (
            <Answer key={i}>
              <div className={`answer ${streaming ? "is-streaming" : ""}`}>
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
              </div>
              {!streaming && <CopyButton text={message.content} />}
            </Answer>
          )
        })}

        {status === "waiting" && (
          <Answer>
            <div role="status" className="flex h-7 items-center">
              <span className="thinking" />
              <span className="sr-only">Thinking</span>
            </div>
          </Answer>
        )}

        {error && (
          <div role="alert" className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border border-input px-4 py-3 text-[15px]">
            <span className="min-w-0 flex-1 basis-60 [overflow-wrap:anywhere]">{error}</span>
            <button
              type="button"
              onClick={onRetry}
              className="min-h-9 cursor-pointer font-medium underline underline-offset-4"
            >
              Try again
            </button>
          </div>
        )}
      </div>
    </main>
  )
}
