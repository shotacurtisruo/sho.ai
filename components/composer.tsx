"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowUp, Square } from "lucide-react"
import { LINKS } from "@/lib/site"

interface ComposerProps {
  busy: boolean
  /* Match the home screen's column instead of the conversation's */
  wide: boolean
  onAsk: (question: string) => void
  onStop: () => void
}

export default function Composer({ busy, wide, onAsk, onStop }: ComposerProps) {
  const [text, setText] = useState("")
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${el.scrollHeight}px`
  }, [text])

  const submit = () => {
    if (busy || !text.trim()) return
    onAsk(text)
    setText("")
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
      className={`mx-auto w-full px-5 pb-[max(14px,env(safe-area-inset-bottom))] pt-3 sm:px-8 ${wide ? "max-w-[1120px]" : "max-w-[720px]"}`}
    >
      <div className="flex items-end gap-2 rounded-[2px] border border-input bg-card p-1.5 transition-colors focus-within:border-primary">
        <textarea
          ref={ref}
          value={text}
          rows={1}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            // While an IME is composing (Japanese input), Enter picks the word.
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              submit()
            }
          }}
          placeholder="Ask a question"
          aria-label="Ask a question"
          className="max-h-40 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 text-[16px] leading-6 placeholder:text-muted-foreground focus:outline-none"
        />
        {busy ? (
          <button
            type="button"
            onClick={onStop}
            aria-label="Stop answering"
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-[2px] border border-input transition-colors hover:border-primary"
          >
            <Square className="size-3.5 fill-current" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!text.trim()}
            aria-label="Send"
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-[2px] bg-primary text-primary-foreground transition-opacity disabled:cursor-default disabled:opacity-35"
          >
            <ArrowUp className="size-5" aria-hidden="true" />
          </button>
        )}
      </div>
      <p className="mt-2 text-center text-[13px] text-muted-foreground">
        It can get things wrong. The real me is at{" "}
        <a href={LINKS.portfolio} className="underline underline-offset-2 hover:text-foreground">
          shotacurtisruo.cc
        </a>
      </p>
    </form>
  )
}
