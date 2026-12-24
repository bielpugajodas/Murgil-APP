import unit01 from '../content/unit-01.json'

export type Lang = 'ca' | 'gl' | 'eu'
export const LANGS: Lang[] = ['ca', 'gl', 'eu']

export interface Phrase {
  id: number
  ca: string
  gl: string
  eu: string
  /** The missing word first, then the wrong options. */
  gap?: Record<Lang, string[]>
  /** Other correct ways to say it, per language. */
  accept?: Partial<Record<Lang, string[]>>
  /** Wording shown as the translation when the sentence names the language being learnt. */
  asSource?: Record<Lang, Partial<Record<Lang, string>>>
}

export interface Lesson {
  id: number
  title: Record<Lang, string>
  phrases: number[]
  listen: number[]
  match: number[]
  order: number[]
  fill: number[]
  write: number[]
}

export interface Line {
  who: string
  ca: string
  gl: string
  eu: string
}

export interface Unit {
  id: number
  reviewed: Record<Lang, boolean>
  phrases: Phrase[]
  lessons: Lesson[]
  dialogue: Line[]
  notes: Record<string, { title: string; body: string[] }>
}

export const unit = unit01 as Unit

/** The lesson after which nothing but the dialogue is left. */
export const DIALOGUE = unit.lessons.length + 1
/** The grammar note is taught at the start of this lesson, where its examples appear. */
export const NOTE_LESSON = 2

export const phrase = (id: number): Phrase => {
  const found = unit.phrases.find((p) => p.id === id)
  if (!found) throw new Error(`Unknown phrase ${id}`)
  return found
}

export const lessonPhrases = (l: Lesson): Phrase[] =>
  unit.phrases.filter((p) => p.id >= l.phrases[0] && p.id <= l.phrases[1])

/** What a speaker of `from` reads as the meaning of a phrase of the `to` course. */
export const meaning = (p: Phrase, from: Lang, to: Lang): string => p.asSource?.[from]?.[to] ?? p[from]

/** Every answer that counts as a correct translation of the phrase into `to`. */
export function translations(p: Phrase, from: Lang, to: Lang): string[] {
  const sameMeaning = unit.phrases.filter((q) => meaning(q, from, to) === meaning(p, from, to))
  return [p, ...sameMeaning.filter((q) => q !== p)].flatMap((q) => [q[to], ...(q.accept?.[to] ?? [])])
}
