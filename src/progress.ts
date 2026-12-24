import type { Lang } from './content'

export interface Card {
  box: number
  /** Local day, YYYY-MM-DD. */
  due: string
}

export interface Course {
  done: number[]
  cards: Record<number, Card>
}

export interface Report {
  course: string
  phrase: number
  text: string
  day: string
}

export interface State {
  from?: Lang
  to?: Lang
  courses: Record<string, Course>
  reports: Report[]
}

const KEY = 'murgil.v1'
/** Days until the next review, by box. */
const WAIT = [0, 1, 3, 7, 14, 30]

export const emptyCourse = (): Course => ({ done: [], cards: {} })

export function load(): State {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved) return { courses: {}, reports: [], ...JSON.parse(saved) }
  } catch {
    // Storage can be blocked or damaged; the app then works for this visit only.
  }
  return { courses: {}, reports: [] }
}

export function save(state: State): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // Same as above.
  }
}

export function day(offset = 0, now = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset)
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
}

/** A phrase enters the review when it is failed; getting it right moves it further away. */
export function answer(course: Course, id: number, right: boolean, now = new Date()): Course {
  const card = course.cards[id]
  if (right && !card) return course
  const box = right ? Math.min(card.box + 1, WAIT.length - 1) : 0
  return { ...course, cards: { ...course.cards, [id]: { box, due: day(WAIT[box], now) } } }
}

export const due = (course: Course, now = new Date()): { id: number; box: number }[] =>
  Object.entries(course.cards)
    .filter(([, c]) => c.due <= day(0, now))
    .map(([id, c]) => ({ id: Number(id), box: c.box }))
    .sort((a, b) => a.box - b.box)
