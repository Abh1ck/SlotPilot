import { preferredVoice } from '../utils/copilotCommands'
import { useEffect, useRef, useState } from 'react'
type Recognition = {
  lang: string
  interimResults: boolean
  onresult: (e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void
  onend: () => void
  onerror: (e: { error: string }) => void
  start: () => void
  abort: () => void
}
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition
  webkitSpeechRecognition?: new () => Recognition
}
const browser = window as SpeechWindow
const RecognitionAPI = browser.SpeechRecognition ?? browser.webkitSpeechRecognition
export function useVoice(send: (text: string) => Promise<string>, onStop: () => void) {
  const [voiceName, setVoiceName] = useState('')
  useEffect(() => {
    const synth = window.speechSynthesis
    if (!synth) return
    const update = () => setVoiceName(preferredVoice(synth.getVoices())?.name ?? '')
    update()
    synth.addEventListener('voiceschanged', update)
    return () => synth.removeEventListener('voiceschanged', update)
  }, [])
  const [phase, setPhase] = useState('Off')
  const [caption, show] = useState('')
  const [language, select] = useState('en-IN')
  const active = phase !== 'Off'
  const finish = useRef(onStop)
  const handler = useRef(send)
  useEffect(() => {
    finish.current = onStop
    handler.current = send
  }, [send, onStop])
  const cancel = useRef<() => void>(() => {})
  function stop(message = '') {
    cancel.current()
    setPhase('Off')
    show(message)
    if (!message) finish.current()
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop()
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', hide)
    return () => {
      cancel.current()
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', hide)
    }
  }, [])
  function start() {
    if (!RecognitionAPI || !window.speechSynthesis || !window.SpeechSynthesisUtterance)
      return stop('Voice unavailable here. Try Chrome with microphone access or type below.')
    const Engine = RecognitionAPI
    let closed = false,
      rec: Recognition | undefined,
      timer = 0,
      silence = 0
    cancel.current = () => {
      if (closed) return
      closed = true
      clearTimeout(timer)
      rec?.abort()
      window.speechSynthesis.cancel()
    }
    function again() {
      if (!closed) timer = window.setTimeout(listen, 300)
    }
    async function answer(text: string) {
      if (/^(stop( listening| voice)?|goodbye|bye|बंद करो)[.!?]*$/i.test(text)) return stop()
      setPhase('Thinking')
      show(text)
      try {
        const reply = await handler.current(text)
        if (closed) return
        if (!reply) return again()
        setPhase('Speaking')
        show(reply)
        const speech = new SpeechSynthesisUtterance(reply.replace(/₹(\d+)/g, '$1 rupees'))
        speech.lang = 'en-IN'
        speech.voice = preferredVoice(window.speechSynthesis.getVoices()) ?? null
        speech.rate = 0.96
        speech.onend = again
        speech.onerror = () => {
          if (!closed) stop('Speech output unavailable. Read the reply below.')
        }
        window.speechSynthesis.speak(speech)
      } catch {
        if (!closed) stop('Voice interrupted. Please try again.')
      }
    }
    function listen() {
      if (closed) return
      setPhase('Listening')
      show('Speak now')
      const r = (rec = new Engine())
      r.lang = language
      r.interimResults = true
      let final = ''
      r.onresult = (e) => {
        if (closed || rec !== r || final) return
        const result = e.results[e.results.length - 1]
        const text = result[0].transcript.trim()
        show(text)
        if (result.isFinal) final = text
      }
      r.onerror = (e) => {
        if (closed || rec !== r || e.error === 'no-speech') return
        stop(
          e.error.includes('not-allowed')
            ? 'Microphone permission denied. Enable it in browser settings.'
            : e.error === 'network'
              ? 'Speech service offline. Check your connection.'
              : 'Microphone or language unavailable. Try typing.',
        )
      }
      r.onend = () => {
        if (closed || rec !== r) return
        rec = undefined
        if (final) {
          silence = 0
          void answer(final)
        } else if (++silence >= 3) stop('Voice paused after silence.')
        else again()
      }
      try {
        r.start()
      } catch {
        stop('Unable to start voice. Check microphone access.')
      }
    }
    listen()
  }
  return { voiceName, phase, active, caption, start, stop, language, select }
}
