"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import type { Answer, Review } from "@/lib/journal/types"
import AutoTextarea from "./auto-textarea"
import { api, FIELD, messageOf, QUIET, SOLID } from "./client"
import PublishedList from "./published-list"
import ReviewStep from "./review-step"

/* The entry in progress. It's kept on the device after every keystroke, so a
   dropped call or a closed tab never costs a spoken answer. */
interface Draft {
  id: string
  date: string
  answers: Answer[]
  step: number
  followedUp: boolean
  review: Review | null
}

const DRAFT_KEY = "sho-journal-draft"

const today = () => {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

const answered = (answers: Answer[]) => answers.filter((a) => a.answer.trim())

/* A draft is worth resuming if it's from today or has something said in it. */
function loadDraft(): Draft | null {
  try {
    const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null") as Draft | null
    if (!draft?.answers?.length) return null
    return draft.date === today() || answered(draft.answers).length ? draft : null
  } catch {
    return null
  }
}

function storeDraft(draft: Draft | null) {
  try {
    if (draft) localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
    else localStorage.removeItem(DRAFT_KEY)
  } catch {
    // Storage is blocked: the entry still works, it just can't be resumed.
  }
}

export default function JournalApp() {
  const router = useRouter()
  const [view, setView] = useState<"write" | "published">("write")
  const [draft, setDraftState] = useState<Draft | null>(null)
  const [working, setWorking] = useState<string | null>("Thinking of questions")
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)

  const setDraft = useCallback((next: Draft | null) => {
    setDraftState(next)
    storeDraft(next)
  }, [])

  const begin = useCallback(async () => {
    setDone(null)
    setError(null)
    setWorking("Thinking of questions")
    const date = today()
    try {
      const { questions } = await api<{ questions: string[] }>("questions", "POST", { date })
      setDraft({
        id: crypto.randomUUID(),
        date,
        answers: questions.map((question) => ({ question, answer: "" })),
        step: 0,
        followedUp: false,
        review: null,
      })
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setWorking(null)
    }
  }, [setDraft])

  useEffect(() => {
    const saved = loadDraft()
    if (saved) {
      // The draft only exists in the browser, so it loads after hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDraftState(saved)
      setWorking(null)
    } else {
      begin()
    }
  }, [begin])

  const finish = async (from: Draft) => {
    setError(null)
    setWorking("Saving and sorting")
    try {
      const { review } = await api<{ review: Review }>("entries", "POST", {
        id: from.id,
        date: from.date,
        answers: answered(from.answers),
      })
      setDraft({ ...from, review })
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setWorking(null)
    }
  }

  const next = async (from: Draft) => {
    if (from.step < from.answers.length - 1) return setDraft({ ...from, step: from.step + 1 })
    if (!answered(from.answers).length) {
      return setError("Answer at least one and I'll have something to save.")
    }
    if (from.followedUp) return finish(from)

    setError(null)
    setWorking("One more")
    // A failed follow-up isn't worth stopping for.
    const { question } = await api<{ question: string | null }>("followup", "POST", {
      answers: answered(from.answers),
    }).catch(() => ({ question: null }))
    const asked = { ...from, followedUp: true }
    if (!question) return finish(asked)
    setDraft({ ...asked, answers: [...from.answers, { question, answer: "" }], step: from.answers.length })
    setWorking(null)
  }

  const publish = async (from: Draft, facts: string[], voice: Answer[]) => {
    setError(null)
    setWorking("Publishing")
    try {
      await api("published", "POST", { id: from.id, date: from.date, facts, voice })
      setDraft(null)
      setDone("The chatbot will know within about a minute.")
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setWorking(null)
    }
  }

  const signOut = async () => {
    await api("session", "DELETE").catch(() => {})
    router.refresh()
  }

  const current = draft?.answers[draft.step]
  const isLast = !!draft && draft.step === draft.answers.length - 1

  let screen: React.ReactNode
  if (view === "published") {
    screen = <PublishedList onSignOut={signOut} />
  } else if (done) {
    screen = (
      <div>
        <h1 className="font-serif text-[clamp(44px,12vw,72px)] leading-none tracking-[-0.02em]">That&apos;s today</h1>
        <p className="mt-5 text-[16px] leading-[1.65] text-soft">{done}</p>
        <button type="button" onClick={begin} className={`${QUIET} -ml-4 mt-6`}>
          Add something else
        </button>
      </div>
    )
  } else if (working && !draft?.review) {
    screen = (
      <div role="status">
        <p className="font-serif text-[32px] italic">{working}</p>
        <span className="thinking mt-6" />
      </div>
    )
  } else if (draft?.review) {
    screen = (
      <ReviewStep
        key={draft.id}
        review={draft.review}
        busy={!!working}
        error={error}
        onPublish={(facts, voice) => publish(draft, facts, voice)}
        onKeepPrivate={() => {
          setError(null)
          setDraft(null)
          setDone("Saved privately. The chatbot won't see any of it.")
        }}
      />
    )
  } else if (draft && current) {
    const type = (answer: string) =>
      setDraft({ ...draft, answers: draft.answers.map((a, i) => (i === draft.step ? { ...a, answer } : a)) })
    screen = (
      <form
        onSubmit={(e) => {
          e.preventDefault()
          next(draft)
        }}
      >
        <p className="text-[15px] text-muted-foreground">
          {draft.step + 1} of {draft.answers.length}
        </p>
        <h1 key={draft.step} className="rise mt-3 font-serif text-[clamp(34px,8.5vw,52px)] italic leading-[1.05] tracking-[-0.01em] text-balance">
          <label htmlFor="answer">{current.question}</label>
        </h1>
        <AutoTextarea
          key={`answer-${draft.step}`}
          id="answer"
          autoFocus
          rows={5}
          value={current.answer}
          onChange={(e) => type(e.target.value)}
          placeholder="Tap the mic on your keyboard and talk"
          className={`${FIELD} mt-7 max-h-[45dvh] min-h-36 resize-none`}
        />
        {error && (
          <p role="alert" className="mt-4 border border-input px-4 py-3 text-[16px]">
            {error}
          </p>
        )}
        <div className="mt-4 flex items-center gap-2">
          <button type="submit" className={SOLID}>
            {isLast && draft.followedUp ? "Finish" : current.answer.trim() ? "Next" : "Skip"}
          </button>
          {draft.step > 0 && (
            <button type="button" onClick={() => setDraft({ ...draft, step: draft.step - 1 })} className={QUIET}>
              Back
            </button>
          )}
          {!(isLast && draft.followedUp) && answered(draft.answers).length > 0 && (
            <button type="button" onClick={() => finish({ ...draft, followedUp: true })} className={`${QUIET} ml-auto`}>
              Finish now
            </button>
          )}
        </div>
      </form>
    )
  } else {
    screen = (
      <div role="alert">
        <p className="text-[16px] leading-[1.65]">{error}</p>
        <button type="button" onClick={begin} className={`${SOLID} mt-6`}>
          Try again
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[680px] flex-col px-5 pb-16 pt-[max(12px,env(safe-area-inset-top))] sm:px-8">
      <header className="flex items-center justify-between">
        <span className="font-serif text-[26px] leading-none">Journal</span>
        <button
          type="button"
          onClick={() => setView(view === "write" ? "published" : "write")}
          className={`${QUIET} -mr-4`}
        >
          {view === "write" ? "What the bot knows" : "Back to today"}
        </button>
      </header>
      <main className="pt-10 sm:pt-16">{screen}</main>
    </div>
  )
}
