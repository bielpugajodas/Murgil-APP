export type Verdict = 'right' | 'accent' | 'wrong'

/** Ignores case, punctuation, spacing and the shape of the apostrophe. */
export const normalize = (s: string): string =>
  s
    .toLowerCase()
    .normalize('NFC')
    .replace(/[’'`´]/g, "'")
    .replace(/[.,;:!?¡¿«»"…]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const bare = (s: string): string => normalize(s).normalize('NFD').replace(/\p{M}/gu, '')

/** A forgotten accent is pointed out but is not a mistake. */
export function check(answer: string, accepted: string[]): Verdict {
  if (accepted.some((a) => normalize(a) === normalize(answer))) return 'right'
  if (accepted.some((a) => bare(a) === bare(answer))) return 'accent'
  return 'wrong'
}
