import { type Lang, type Lesson, NOTE_LESSON, type Phrase, lessonPhrases, meaning, phrase, unit } from './content'

export type Step =
  | { kind: 'note' }
  | { kind: 'learn'; phrase: Phrase }
  | { kind: 'listen'; phrase: Phrase; options: string[] }
  | { kind: 'match'; phrases: Phrase[] }
  | { kind: 'order'; phrase: Phrase; tiles: string[] }
  | { kind: 'fill'; phrase: Phrase; before: string; after: string; answer: string; options: string[] }
  | { kind: 'write'; phrase: Phrase }

const NAMES = ['Laia', 'Pau', 'Ane', 'Brais']

export function shuffle<T>(list: T[]): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

const unique = (list: string[]): string[] => [...new Set(list)]

export const words = (s: string): string[] =>
  s.split(/\s+/).map((w) => {
    const clean = w.replace(/[.,!?]/g, '')
    return NAMES.some((n) => clean.includes(n)) ? clean : clean.toLowerCase()
  })

/** Phrases taught near this one, nearest first, to draw wrong options from. */
const neighbours = (p: Phrase): Phrase[] =>
  unit.phrases.filter((q) => q !== p).sort((a, b) => Math.abs(a.id - p.id) - Math.abs(b.id - p.id))

export function listenStep(p: Phrase, from: Lang, to: Lang): Step {
  const right = meaning(p, from, to)
  const wrong = unique(neighbours(p).filter((q) => q[to] !== p[to]).map((q) => meaning(q, from, to))).filter((t) => t !== right)
  return { kind: 'listen', phrase: p, options: shuffle([right, ...wrong.slice(0, 3)]) }
}

export function orderStep(p: Phrase, to: Lang): Step {
  const own = words(p[to])
  const extra = unique(neighbours(p).slice(0, 6).flatMap((q) => words(q[to]))).filter(
    (w) => !own.includes(w) && !NAMES.some((n) => w.includes(n)),
  )
  return { kind: 'order', phrase: p, tiles: shuffle([...own, ...shuffle(extra).slice(0, own.length > 5 ? 1 : 2)]) }
}

export function fillStep(p: Phrase, to: Lang): Step {
  if (!p.gap) throw new Error(`Phrase ${p.id} has no gap`)
  const [answer] = p.gap[to]
  const at = p[to].search(new RegExp(`(?<!\\p{L})${answer}(?!\\p{L})`, 'u'))
  if (at < 0) throw new Error(`«${answer}» is not in «${p[to]}»`)
  return {
    kind: 'fill',
    phrase: p,
    before: p[to].slice(0, at),
    after: p[to].slice(at + answer.length),
    answer,
    options: shuffle(p.gap[to]),
  }
}

export function lessonSteps(lesson: Lesson, from: Lang, to: Lang): Step[] {
  return [
    ...(lesson.id === NOTE_LESSON ? [{ kind: 'note' } as Step] : []),
    ...lessonPhrases(lesson).map((p): Step => ({ kind: 'learn', phrase: p })),
    ...lesson.listen.map((id) => listenStep(phrase(id), from, to)),
    { kind: 'match', phrases: lesson.match.map(phrase) },
    ...lesson.order.map((id) => orderStep(phrase(id), to)),
    ...lesson.fill.map((id) => fillStep(phrase(id), to)),
    ...lesson.write.map((id): Step => ({ kind: 'write', phrase: phrase(id) })),
  ]
}

/** Review goes from recognising to producing as a phrase climbs the boxes. */
export function reviewSteps(cards: { id: number; box: number }[], from: Lang, to: Lang): Step[] {
  return cards.map(({ id, box }): Step => {
    const p = phrase(id)
    if (box === 0) return listenStep(p, from, to)
    if (box === 1 && words(p[to]).length > 2) return orderStep(p, to)
    return { kind: 'write', phrase: p }
  })
}
