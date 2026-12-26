import { ArrowUpRight } from "lucide-react"
import Portrait from "@/components/portrait"
import { STARTERS } from "@/lib/site"

export default function HomeScreen({ onAsk }: { onAsk: (question: string) => void }) {
  return (
    <div className="mx-auto grid min-h-full w-full max-w-[1120px] content-center gap-x-16 px-5 py-8 sm:px-8 md:grid-cols-[minmax(0,1fr)_minmax(0,340px)] md:items-end">
      <div>
        <Portrait className="unveil mb-6 h-28 w-28 rounded-[2px] md:hidden" sizes="112px" priority />
        <h1 className="font-serif text-[clamp(60px,min(10vw,14dvh),136px)] leading-[0.9] tracking-[-0.03em]">
          <span className="rise block">Ask me</span>
          <span className="rise block italic" style={{ "--delay": "90ms" } as React.CSSProperties}>
            anything
          </span>
        </h1>
        <p
          className="rise mt-6 max-w-[44ch] text-[16px] leading-[1.65] text-soft"
          style={{ "--delay": "200ms" } as React.CSSProperties}
        >
          I&apos;m Shota, or at least an AI that answers for me. It reads the notes I keep about my
          work, school and projects.
        </p>
        <ul className="rise mt-8 border-t border-border" style={{ "--delay": "300ms" } as React.CSSProperties}>
          {STARTERS.map((question) => (
            <li key={question} className="border-b border-border">
              <button
                type="button"
                onClick={() => onAsk(question)}
                className="starter flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-4 py-2 text-left text-[16px]"
              >
                {question}
                <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </div>
      <Portrait
        className="unveil hidden aspect-[4/5] max-h-[62dvh] w-full rounded-[2px] md:block"
        sizes="340px"
        priority
      />
    </div>
  )
}
