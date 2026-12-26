import type { Metadata } from "next"
import JournalApp from "@/components/journal/journal-app"
import SignIn from "@/components/journal/sign-in"
import { isSignedIn, missingSettings } from "@/lib/journal/auth"

// Settings and sign-in are checked on every visit, never baked in at build time.
export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Journal",
  description: "Shota's private journal.",
  robots: { index: false, follow: false },
  manifest: "/journal.webmanifest",
  appleWebApp: { capable: true, title: "Journal", statusBarStyle: "black" },
}

export default async function JournalPage() {
  const missing = missingSettings()
  if (missing.length) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-[560px] flex-col justify-center px-5 sm:px-8">
        <h1 className="font-serif text-[44px] leading-none">Not set up yet</h1>
        <p className="mt-5 text-[16px] leading-[1.65] text-soft">
          Add these environment variables in Vercel, then redeploy:
        </p>
        <ul className="mt-4 list-disc pl-5 text-[16px] leading-[1.8]">
          {missing.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      </main>
    )
  }
  return (await isSignedIn()) ? <JournalApp /> : <SignIn />
}
