"use client"

import { useState } from "react"
import type { Answer, Review } from "@/lib/journal/types"
import AutoTextarea from "./auto-textarea"
import { FIELD, QUIET, SOLID } from "./client"

interface ReviewStepProps {
  review: Review
  busy: boolean
  error: string | null
  onPublish: (facts: string[], voice: Answer[]) => void
  onKeepPrivate: () => void
}

function Pick({ on, label, onToggle, children }: { on: boolean; label: string; onToggle: () => void; children: React.ReactNode }) {
  return (
    <li className="flex gap-1 border-b border-border py-3">
      <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
        <input type="checkbox" checked={on} onChange={onToggle} aria-label={label} className="size-5 cursor-pointer accent-primary" />
      </label>
      <div className={`min-w-0 flex-1 transition-opacity ${on ? "" : "opacity-45"}`}>{children}</div>
    </li>
  )
}

const EDITABLE =
  "block w-full resize-none overflow-hidden rounded-[2px] border border-transparent bg-transparent px-2 py-2 text-[16px] leading-[1.6] hover:border-border focus:border-primary focus:outline-none"

export default function ReviewStep({ review, busy, error, onPublish, onKeepPrivate }: ReviewStepProps) {
  const [facts, setFacts] = useState(() => review.facts.map((text) => ({ text, on: true })))
  const [voice, setVoice] = useState(() => review.voice.map((v) => ({ ...v, on: true })))

  const pickedFacts = facts.filter((f) => f.on && f.text.trim()).map((f) => f.text)
  const pickedVoice = voice.filter((v) => v.on && v.answer.trim()).map(({ question, answer }) => ({ question, answer }))
  const count = pickedFacts.length + pickedVoice.length
  const nothing = facts.length + voice.length === 0

  const editFact = (i: number, change: Partial<(typeof facts)[number]>) =>
    setFacts((all) => all.map((f, j) => (j === i ? { ...f, ...change } : f)))
  const editVoice = (i: number, change: Partial<(typeof voice)[number]>) =>
    setVoice((all) => all.map((v, j) => (j === i ? { ...v, ...change } : v)))

  return (
    <div>
      <h1 className="font-serif text-[clamp(36px,9vw,52px)] leading-none tracking-[-0.02em]">
        {nothing ? "Nothing to publish" : "What can go public?"}
      </h1>
      <p className="mt-4 text-[16px] leading-[1.65] text-soft">
        {nothing
          ? "Your entry is saved privately. Nothing in it looked right for the chatbot."
          : "Your full entry is saved privately. Anyone can ask the chatbot about what you tick here. Tap a line to edit it."}
      </p>

      {facts.length > 0 && (
        <section className="mt-9">
          <h2 className="font-serif text-[26px]">What it learns</h2>
          <ul className="mt-2 border-t border-border">
            {facts.map((fact, i) => (
              <Pick key={i} on={fact.on} label={`Publish: ${fact.text}`} onToggle={() => editFact(i, { on: !fact.on })}>
                <AutoTextarea
                  rows={1}
                  value={fact.text}
                  aria-label="Edit this fact"
                  onChange={(e) => editFact(i, { text: e.target.value })}
                  className={EDITABLE}
                />
              </Pick>
            ))}
          </ul>
        </section>
      )}

      {voice.length > 0 && (
        <section className="mt-9">
          <h2 className="font-serif text-[26px]">How you said it</h2>
          <ul className="mt-2 border-t border-border">
            {voice.map((v, i) => (
              <Pick key={i} on={v.on} label={`Publish your answer to: ${v.question}`} onToggle={() => editVoice(i, { on: !v.on })}>
                <p className="px-2 pt-2 font-serif text-[20px] italic leading-tight">{v.question}</p>
                <AutoTextarea
                  rows={1}
                  value={v.answer}
                  aria-label="Edit this answer"
                  onChange={(e) => editVoice(i, { answer: e.target.value })}
                  className={EDITABLE}
                />
              </Pick>
            ))}
          </ul>
        </section>
      )}

      {review.leftOut.length > 0 && (
        <section className="mt-9">
          <h2 className="font-serif text-[26px]">Kept private</h2>
          <ul className="mt-2 list-disc pl-5 text-[15px] leading-[1.7] text-soft">
            {review.leftOut.map((text, i) => (
              <li key={i}>{text}</li>
            ))}
          </ul>
        </section>
      )}

      {error && (
        <p role="alert" className={`${FIELD} mt-8`}>
          {error}
        </p>
      )}

      <div className="mt-8 flex flex-wrap gap-2">
        {nothing ? (
          <button type="button" onClick={onKeepPrivate} className={SOLID}>
            Done
          </button>
        ) : (
          <>
            <button type="button" disabled={busy || !count} onClick={() => onPublish(pickedFacts, pickedVoice)} className={SOLID}>
              {busy ? "Publishing" : count === 1 ? "Publish 1 line" : `Publish ${count} lines`}
            </button>
            <button type="button" disabled={busy} onClick={onKeepPrivate} className={QUIET}>
              Keep it all private
            </button>
          </>
        )}
      </div>
    </div>
  )
}
