import { useCallback, useEffect, useRef, useState } from 'react'

const LOCALES = { fr: 'fr-FR', en: 'en-US', ar: 'ar-SA' }
const FEMININE = ['Amélie', 'Audrey', 'Aurélie', 'Marie', 'Julie', 'Hortense', 'Samantha', 'Karen', 'Moira', 'Tessa', 'Serena', 'Zira', 'Jenny', 'Aria', 'Laila', 'Mariam', 'Hoda', 'Salma', 'Zariyah']

function pickVoice(lang) {
  const voices = window.speechSynthesis.getVoices()
  const matching = voices.filter((voice) => voice.lang?.toLowerCase().startsWith(lang))
  // NOVA speaks with a feminine voice when the device has one (names used by macOS, iOS, Windows, Android).
  const isFeminine = (v) => FEMININE.some((name) => v.name.includes(name))
  const feminine = matching.find((v) => isFeminine(v) && v.lang === LOCALES[lang]) ?? matching.find(isFeminine)
  // Otherwise a local voice (works offline, starts faster), then the exact locale.
  return feminine ?? matching.find((v) => v.localService && v.lang === LOCALES[lang]) ?? matching.find((v) => v.localService) ?? matching[0] ?? null
}

/**
 * Text-to-speech with the browser's built-in Web Speech API (no library,
 * nothing sent by our code). `available` is false when the device has no
 * voice for the current language: the guide then stays silent rather than
 * reading Arabic with a French voice.
 */
export function useSpeech(lang) {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window
  const [voice, setVoice] = useState(() => (supported ? pickVoice(lang) : null))
  const [speaking, setSpeaking] = useState(false)
  const current = useRef(null)

  useEffect(() => {
    if (!supported) return undefined
    const update = () => setVoice(pickVoice(lang))
    // Voices often load after the page: listen for them.
    window.speechSynthesis.addEventListener('voiceschanged', update)
    const first = setTimeout(update, 0)
    return () => {
      clearTimeout(first)
      window.speechSynthesis.removeEventListener('voiceschanged', update)
    }
  }, [lang, supported])

  const stop = useCallback(() => {
    if (!supported) return
    current.current = null
    window.speechSynthesis.cancel()
    setSpeaking(false)
  }, [supported])

  const speak = useCallback(
    (text) => {
      if (!supported || !voice) return
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.voice = voice
      utterance.lang = voice.lang
      utterance.rate = 1.02
      utterance.pitch = 1.1
      utterance.onstart = () => current.current === utterance && setSpeaking(true)
      utterance.onend = utterance.onerror = () => current.current === utterance && setSpeaking(false)
      current.current = utterance
      window.speechSynthesis.speak(utterance)
    },
    [supported, voice],
  )

  // Never keep talking after the guide is gone.
  useEffect(() => () => supported && window.speechSynthesis.cancel(), [supported])

  return { supported, available: Boolean(voice), speaking, speak, stop }
}
