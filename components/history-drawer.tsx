"use client"

import { useEffect, useRef } from "react"
import { Trash2, X } from "lucide-react"
import type { ChatSession } from "@/lib/chat"

interface HistoryDrawerProps {
  isOpen: boolean
  sessions: ChatSession[]
  activeId: string | null
  onOpenChat: (id: string) => void
  onRemove: (id: string) => void
  onClose: () => void
}

export default function HistoryDrawer(props: HistoryDrawerProps) {
  const { isOpen, sessions, activeId, onOpenChat, onRemove, onClose } = props
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (isOpen) ref.current?.showModal()
    else ref.current?.close()
  }, [isOpen])

  return (
    <dialog
      ref={ref}
      className="drawer"
      aria-labelledby="history-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between px-5 pb-4 pt-5">
          <h2 id="history-title" className="font-serif text-[32px] leading-none">
            Past chats
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-2.5 flex size-11 cursor-pointer items-center justify-center text-soft hover:text-foreground"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        {sessions.length === 0 ? (
          <p className="px-5 text-[15px] leading-relaxed text-soft">
            Nothing here yet. Your chats are saved in this browser only.
          </p>
        ) : (
          <>
            <ul className="min-h-0 flex-1 overflow-y-auto border-t border-border">
              {sessions.map((s) => (
                <li key={s.id} className="flex items-stretch border-b border-border">
                  <button
                    type="button"
                    onClick={() => onOpenChat(s.id)}
                    aria-current={s.id === activeId || undefined}
                    className="min-w-0 flex-1 cursor-pointer truncate py-4 pl-5 text-left text-[15px] text-soft transition-colors hover:text-foreground aria-[current]:font-medium aria-[current]:text-foreground"
                  >
                    {s.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemove(s.id)}
                    aria-label={`Delete “${s.title}”`}
                    className="flex w-12 shrink-0 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <p className="px-5 py-4 text-[13px] text-muted-foreground">Saved in this browser only.</p>
          </>
        )}
      </div>
    </dialog>
  )
}
