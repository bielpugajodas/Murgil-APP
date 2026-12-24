import { type Lang, unit } from './content'

// content/audio/<unit>/<lang>/<clip>.mp3, picked up at build time. Clips are optional:
// without one, the device's own voice reads the sentence if it has that language.
const files = import.meta.glob<string>('../content/audio/**/*.mp3', { eager: true, query: '?url', import: 'default' })

export const phraseClip = (id: number): string => String(id).padStart(2, '0')
export const lineClip = (index: number): string => `d${index + 1}`

const clipUrl = (lang: Lang, clip: string): string | undefined => files[`../content/audio/${unit.id}/${lang}/${clip}.mp3`]

const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : undefined
const deviceVoice = (lang: Lang) => synth?.getVoices().find((v) => v.lang.toLowerCase().split(/[-_]/)[0] === lang)

export const canSpeak = (lang: Lang, clip: string): boolean => Boolean(clipUrl(lang, clip) ?? deviceVoice(lang))

/** Device voices can arrive after the page has loaded. */
export function onVoices(callback: () => void): () => void {
  synth?.addEventListener?.('voiceschanged', callback)
  return () => synth?.removeEventListener?.('voiceschanged', callback)
}

let current: HTMLAudioElement | undefined

export function stop(): void {
  current?.pause()
  current = undefined
  synth?.cancel()
}

/** Resolves when the sentence has been read, or at once if it cannot be. */
export function speak(lang: Lang, clip: string, text: string, slow = false): Promise<void> {
  stop()
  const url = clipUrl(lang, clip)
  return new Promise((resolve) => {
    if (url) {
      const audio = new Audio(url)
      current = audio
      audio.playbackRate = slow ? 0.7 : 1
      audio.onended = audio.onpause = audio.onerror = () => resolve()
      audio.play().catch(() => resolve())
      return
    }
    const voice = deviceVoice(lang)
    if (!synth || !voice) return resolve()
    const said = new SpeechSynthesisUtterance(text)
    said.voice = voice
    said.lang = voice.lang
    said.rate = slow ? 0.6 : 0.9
    said.onend = said.onerror = () => resolve()
    synth.speak(said)
  })
}
