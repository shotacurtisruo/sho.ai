"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { api, FIELD, messageOf, SOLID } from "./client"

export default function SignIn() {
  const router = useRouter()
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await api("session", "POST", { password })
      router.refresh()
    } catch (err) {
      setError(messageOf(err))
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-[400px] flex-col justify-center px-5">
      <h1 className="font-serif text-[56px] leading-none tracking-[-0.02em]">Journal</h1>
      <form onSubmit={submit} className="mt-8 flex flex-col gap-3">
        <input type="text" name="username" autoComplete="username" defaultValue="shota" hidden readOnly />
        <label htmlFor="password" className="text-[15px] text-soft">
          Password
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={FIELD}
        />
        <button type="submit" disabled={busy || !password} className={SOLID}>
          Open
        </button>
        <p role="alert" className="min-h-6 text-[15px]">
          {error}
        </p>
      </form>
    </main>
  )
}
