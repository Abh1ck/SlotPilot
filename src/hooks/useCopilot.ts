import type { AssistantControls } from '../services/directions'
import { useVoice } from '../hooks/useVoice'
import { useState, useRef } from 'react'
import { runPillOit, type PillOitCard, type PillOitPending } from '../services/pilloit'
import { useStore } from '../services/store'

type Msg = {
  id: string
  role: 'user' | 'assistant'
  text: string
  cards?: PillOitCard[]
  pending?: PillOitPending
  navigateTo?: string
}

export function useCopilot({
  go,
  navigating,
  controls,
}: {
  controls: AssistantControls
  navigating: boolean
  go: (hash: string) => void
}) {
  const store = useStore()
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const [pending, setPending] = useState<PillOitPending | null>(null)
  const [lastCards, setLastCards] = useState<PillOitCard[]>([])
  const [msgs, setMsgs] = useState<Msg[]>([])
  const voice = useVoice(send, () => {
    if (navigating) setOpen(false)
  })
  const generation = useRef(0)
  function clear() {
    voice.stop()
    generation.current++
    setPending(null)
    setLastCards([])
    setMsgs([])
    setInput('')
  }
  function close() {
    generation.current++
    voice.stop()
    setOpen(false)
  }
  async function send(text: string, cards = lastCards) {
    const q = text.trim()
    if (!q || typing) return ''
    const version = generation.current
    setInput('')
    setMsgs((m) => [
      ...m,
      {
        id: `u-${Date.now()}`,
        role: 'user',
        text: cards !== lastCards && cards[0] ? 'Request ' + cards[0].name : q,
      },
    ])
    setTyping(true)
    try {
      const reply = await runPillOit(
        q,
        pending,
        cards,
        store,
        navigating,
        controls.query,
        controls.preview,
      )
      if (version !== generation.current) return ''
      if (reply.cards) setLastCards(reply.cards)
      setPending(reply.pending ?? null)
      setMsgs((m) => [
        ...m,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: reply.text,
          cards: reply.cards,
          pending: reply.pending,
          navigateTo: reply.navigateTo,
        },
      ])
      if (reply.plan) controls.plan(reply.plan, reply.lotId, reply.directions)
      if (reply.navigateTo) go(reply.navigateTo)
      if (reply.startingTrip || reply.reveal) setOpen(false)
      return reply.text
    } catch {
      if (version !== generation.current) return ''
      const text = 'I could not complete that request. Please try again.'
      setMsgs((m) => [...m, { id: String(Date.now()), role: 'assistant', text }])
      return text
    } finally {
      setTyping(false)
    }
  }

  return {
    open,
    setOpen,
    close,
    clear,
    voice,
    input,
    setInput,
    typing,
    msgs,
    pending,
    send,
    navigating,
    lastCards,
  }
}
export type Copilot = ReturnType<typeof useCopilot>
