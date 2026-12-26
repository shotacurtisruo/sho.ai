"use client"

import { useState } from "react"
import { History, Plus } from "lucide-react"
import Composer from "@/components/composer"
import Conversation from "@/components/conversation"
import HistoryDrawer from "@/components/history-drawer"
import HomeScreen from "@/components/home-screen"
import { useChat } from "@/hooks/use-chat"

const NAV_BUTTON =
  "flex min-h-11 cursor-pointer items-center gap-2 px-3 text-[15px] text-soft transition-colors hover:text-foreground"

export default function ChatInterface() {
  const chat = useChat()
  const [historyOpen, setHistoryOpen] = useState(false)
  const isHome = chat.messages.length === 0

  return (
    <div className="relative z-10 flex h-dvh flex-col">
      <header className="flex items-center justify-between py-3 pl-5 pr-2 sm:pl-8 sm:pr-5">
        <button
          type="button"
          onClick={chat.startNew}
          aria-label="Sho AI, home"
          className="min-h-11 cursor-pointer font-serif text-[26px] leading-none"
        >
          <span className="italic">Sho</span> AI
        </button>
        <nav className="flex">
          {!isHome && (
            <button type="button" onClick={chat.startNew} className={NAV_BUTTON}>
              <Plus className="size-4" aria-hidden="true" />
              New chat
            </button>
          )}
          <button type="button" onClick={() => setHistoryOpen(true)} className={NAV_BUTTON}>
            <History className="size-4" aria-hidden="true" />
            Past chats
          </button>
        </nav>
      </header>

      {isHome ? (
        <main className="min-h-0 flex-1 overflow-y-auto">
          <HomeScreen onAsk={chat.ask} />
        </main>
      ) : (
        <Conversation
          key={chat.activeId}
          messages={chat.messages}
          status={chat.status}
          error={chat.error}
          onRetry={chat.retry}
        />
      )}

      <Composer busy={chat.busy} wide={isHome} onAsk={chat.ask} onStop={chat.stop} />

      <HistoryDrawer
        isOpen={historyOpen}
        sessions={chat.sessions}
        activeId={chat.activeId}
        onOpenChat={(id) => {
          chat.open(id)
          setHistoryOpen(false)
        }}
        onRemove={chat.remove}
        onClose={() => setHistoryOpen(false)}
      />
    </div>
  )
}
