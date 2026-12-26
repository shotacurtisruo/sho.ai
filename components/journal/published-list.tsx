"use client"

import { useEffect, useState } from "react"
import { Trash2 } from "lucide-react"
import type { Published } from "@/lib/journal/types"
import { api, messageOf, QUIET } from "./client"

function Line({ date, onRemove, busy, children }: { date: string; onRemove: () => void; busy: boolean; children: React.ReactNode }) {
  return (
    <li className="flex gap-2 border-b border-border py-4">
      <div className="min-w-0 flex-1 text-[16px] leading-[1.6] [overflow-wrap:anywhere]">
        {children}
        <time dateTime={date} className="mt-1 block text-[13px] text-muted-foreground">
          {new Date(`${date}T12:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
        </time>
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={onRemove}
        aria-label="Remove from the chatbot"
        className="flex size-11 shrink-0 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:opacity-35"
      >
        <Trash2 className="size-4" aria-hidden="true" />
      </button>
    </li>
  )
}

export default function PublishedList({ onSignOut }: { onSignOut: () => void }) {
  const [published, setPublished] = useState<Published | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api<Published>("published", "GET").then(setPublished, (e) => setError(messageOf(e)))
  }, [])

  const remove = async (id: string) => {
    if (!window.confirm("Remove this from the chatbot?")) return
    setBusy(true)
    setError(null)
    try {
      setPublished(await api<Published>("published", "DELETE", { id }))
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setBusy(false)
    }
  }

  const empty = published && published.facts.length + published.voice.length === 0

  return (
    <div>
      <h1 className="font-serif text-[clamp(36px,9vw,52px)] leading-none tracking-[-0.02em]">What the bot knows</h1>
      <p className="mt-4 text-[16px] leading-[1.65] text-soft">
        {empty
          ? "Nothing from your journal yet."
          : "Everything you've published from your journal. Removed lines are gone from the chatbot within about a minute."}
      </p>
      {error && <p role="alert" className="mt-6 border border-input px-4 py-3 text-[16px]">{error}</p>}
      {!published && !error && <span className="thinking mt-10" role="status" aria-label="Loading" />}

      {published && published.facts.length > 0 && (
        <section className="mt-9">
          <h2 className="font-serif text-[26px]">Facts</h2>
          <ul className="mt-2 border-t border-border">
            {published.facts.toReversed().map((f) => (
              <Line key={f.id} date={f.date} busy={busy} onRemove={() => remove(f.id)}>
                {f.text}
              </Line>
            ))}
          </ul>
        </section>
      )}
      {published && published.voice.length > 0 && (
        <section className="mt-9">
          <h2 className="font-serif text-[26px]">How you talk</h2>
          <ul className="mt-2 border-t border-border">
            {published.voice.toReversed().map((v) => (
              <Line key={v.id} date={v.date} busy={busy} onRemove={() => remove(v.id)}>
                <span className="block font-serif text-[20px] italic leading-tight">{v.question}</span>
                <span className="mt-1 block text-soft">{v.answer}</span>
              </Line>
            ))}
          </ul>
        </section>
      )}

      <button type="button" onClick={onSignOut} className={`${QUIET} -ml-4 mt-8`}>
        Sign out
      </button>
    </div>
  )
}
