import { useEffect, useRef, useEffectEvent } from 'react'
import { createPortal } from 'react-dom'
import {
  Mic,
  Square,
  Send,
  Trash2,
  X,
  ArrowUpRight,
  Footprints,
  IndianRupee,
  MapPin,
  Route,
  Box,
  Ticket,
  Navigation,
  Clock,
  Check,
} from 'lucide-react'
import { MapplsCredit } from './MapplsCredit'
import { PilotAuto } from './PilotAuto'
import { useCopilot, type Copilot } from '../hooks/useCopilot'
import './pilot.css'

const prompts = [
  ['Guide me to UB City', Route],
  ['Parking near Koramangala', MapPin],
  ['Open 3D World', Box],
  ['Booking status', Ticket],
] as const
const parkingPrompts = [
  ['Cheapest option', IndianRupee],
  ['Shortest walk', Footprints],
  ['Show the map', Route],
] as const
const drivingPrompts = [
  ['Next turn', Navigation],
  ['Arrival time', Clock],
  ['Booking status', Ticket],
] as const

function Suggestions({ chat }: { chat: Copilot }) {
  const items = chat.navigating
    ? drivingPrompts
    : chat.lastCards.length
      ? [...parkingPrompts, ...prompts]
      : prompts
  return (
    <div className="pilotSuggestions">
      {items.map(([text, Icon]) => (
        <button
          key={text}
          disabled={chat.typing}
          onClick={(e) => {
            const details = e.currentTarget.closest('details')
            if (details) details.open = false
            void chat.send(text)
          }}
        >
          <Icon />
          {text}
          <ArrowUpRight />
        </button>
      ))}
    </div>
  )
}
function Transcript({ chat }: { chat: Copilot }) {
  const log = useRef<HTMLDivElement>(null)
  const { msgs, typing, send, pending } = chat
  useEffect(() => {
    if (log.current) log.current.scrollTop = msgs.length ? log.current.scrollHeight : 0
  }, [msgs, typing])
  return (
    <div className="pilloitBody" ref={log} role="log" aria-label="Conversation">
      {msgs.length === 0 && (
        <>
          <div className="pilotIntro">
            <PilotAuto wave={!chat.navigating} />
            <div>
              <h2>Hi, need help?</h2>
              <p>
                {chat.navigating
                  ? 'Ask about the road ahead.'
                  : 'I can find parking, map a route or check your booking.'}
              </p>
            </div>
          </div>
          <Suggestions chat={chat} />
        </>
      )}
      {msgs.map((m) => (
        <div key={m.id} className={'pilloitMsg ' + m.role}>
          <p>{m.text}</p>
          {!!m.cards?.length && (
            <div className="pilotLots">
              {m.cards.map((c) => (
                <div className="pilotLot" key={c.id}>
                  <div>
                    <strong>{c.name}</strong>
                    <small>
                      {c.type} · ₹{c.total} est.
                    </small>
                    <small>
                      ~{c.available} free · {Math.round(c.walkM)} m walk{' '}
                      {c.measured ? '· Mappls' : '· est.'}
                    </small>
                  </div>
                  <button
                    disabled={typing}
                    aria-label={'Request ' + c.name}
                    onClick={() => void send('Book the best one', [c])}
                  >
                    Request
                  </button>
                </div>
              ))}
            </div>
          )}
          {m.pending && m.pending === pending && (
            <div className="pilotActions">
              <button disabled={typing} onClick={() => void send('Cancel')}>
                Cancel
              </button>
              <button className="primary" disabled={typing} onClick={() => void send('Confirm')}>
                <Check />
                Confirm ₹{pending.total}
              </button>
            </div>
          )}
        </div>
      ))}
      {typing && (
        <div className="pilotThinking" role="status">
          <span />
          Checking your request…
        </div>
      )}
    </div>
  )
}
function VoiceBar({ chat }: { chat: Copilot }) {
  const { voice: v } = chat
  return (
    <div className="pilotVoice" data-active={v.active}>
      <div>
        <button
          disabled={chat.typing && !v.active}
          onClick={() => (v.active ? v.stop() : v.start())}
        >
          {v.active ? <Square /> : <Mic />}
          {v.active ? 'Stop voice' : 'Start voice'}
        </button>
        <select
          aria-label="Speech recognition language"
          value={v.language}
          disabled={v.active}
          onChange={(e) => v.select(e.target.value)}
        >
          <option value="en-IN">English · India</option>
          <option value="hi-IN">हिन्दी</option>
        </select>
      </div>
      <small role="status">
        {v.caption
          ? (v.active ? v.phase + ' · ' : '') + v.caption
          : 'Replies in English. Your browser may send speech to its provider.'}
      </small>
    </div>
  )
}
export function PillOit(props: Parameters<typeof useCopilot>[0]) {
  const chat = useCopilot(props)
  const { open, close, voice, navigating, typing } = chat
  const launcher = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLElement>(null)
  const escape = useEffectEvent(close)
  const visible = open && !(navigating && voice.active)
  useEffect(() => {
    if (!visible) return
    const button = launcher.current
    panel.current?.focus({ preventScroll: true })
    function dismiss(e: KeyboardEvent) {
      if (e.key === 'Escape') escape()
    }
    document.addEventListener('keydown', dismiss)
    return () => {
      document.removeEventListener('keydown', dismiss)
      button?.focus({ preventScroll: true })
    }
  }, [visible])
  return (
    <>
      <button
        ref={launcher}
        className={'pilloitFab' + (voice.active ? ' active' : '')}
        aria-label={voice.active ? 'Stop voice conversation' : 'Open PillOit Assistant'}
        aria-expanded={visible}
        onClick={() => (voice.active || open ? close() : chat.setOpen(true))}
      >
        <PilotAuto wave={!navigating && !open && !voice.active} />
        <span>
          {voice.active ? voice.phase : navigating || open ? 'PillOit' : 'Hi, need help?'}
        </span>
        {voice.active && <Square />}
      </button>
      {visible &&
        createPortal(
          <section
            className="pilloitDrawer"
            role="dialog"
            tabIndex={-1}
            ref={panel}
            aria-label="PillOit Mobility Copilot"
          >
            <div className="pilloitHead">
              {chat.msgs.length > 0 && <PilotAuto />}
              <div>
                <strong>PillOit</strong>
                <small>
                  {voice.active ? voice.phase : typing ? 'Checking…' : 'Your Bengaluru copilot'}
                </small>
              </div>
              <button
                aria-label="Clear conversation"
                title="Clear conversation"
                onClick={chat.clear}
              >
                <Trash2 />
              </button>
              <button aria-label="Close PillOit" onClick={close}>
                <X />
              </button>
            </div>
            <Transcript chat={chat} />
            {chat.msgs.length > 0 && (
              <details className="pilotMore">
                <summary>Quick actions</summary>
                <Suggestions chat={chat} />
              </details>
            )}
            <VoiceBar chat={chat} />
            <form
              className="pilloitForm"
              onSubmit={(e) => {
                e.preventDefault()
                void chat.send(chat.input)
              }}
            >
              <input
                aria-label="Message PillOit"
                placeholder="English, Hindi or Hinglish…"
                value={chat.input}
                onChange={(e) => chat.setInput(e.target.value)}
              />
              <button
                aria-label="Send message"
                type="submit"
                disabled={typing || !chat.input.trim()}
              >
                <Send />
              </button>
            </form>
            <div className="pilotFoot">
              <span title={voice.voiceName}>Voice · {voice.voiceName || 'Device default'}</span>
              <MapplsCredit />
            </div>
          </section>,
          document.body,
        )}
    </>
  )
}
