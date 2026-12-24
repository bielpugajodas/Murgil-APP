import { describe, expect, it } from 'vitest'
import { check } from './check'
import { LANGS, lessonPhrases, meaning, phrase, translations, unit } from './content'
import { fillStep, lessonSteps, orderStep, words } from './exercises'
import { answer, due, emptyCourse } from './progress'

const courses = LANGS.flatMap((from) => LANGS.filter((to) => to !== from).map((to) => ({ from, to })))

describe('unit 1', () => {
  it('has 40 phrases, in four lessons of ten, written in the three languages', () => {
    expect(unit.phrases.map((p) => p.id)).toEqual(Array.from({ length: 40 }, (_, i) => i + 1))
    for (const lesson of unit.lessons) expect(lessonPhrases(lesson)).toHaveLength(10)
    for (const p of [...unit.phrases, ...unit.dialogue]) for (const l of LANGS) expect(p[l].trim()).not.toBe('')
  })

  it.each(courses)('can be completed from $from to $to', ({ from, to }) => {
    expect(unit.notes[`${from}-${to}`].body.length).toBeGreaterThan(0)
    for (const lesson of unit.lessons) {
      for (const step of lessonSteps(lesson, from, to)) {
        if (step.kind === 'listen') {
          expect(step.options).toContain(meaning(step.phrase, from, to))
          expect(new Set(step.options).size).toBe(4)
        }
        if (step.kind === 'fill') {
          expect(step.before + step.answer + step.after).toBe(step.phrase[to])
          expect(new Set(step.options).size).toBe(3)
        }
        if (step.kind === 'order') {
          for (const w of words(step.phrase[to])) expect(step.tiles).toContain(w)
          expect(check(words(step.phrase[to]).join(' '), translations(step.phrase, from, to))).toBe('right')
        }
        if (step.kind === 'match') expect(new Set(step.phrases.map((p) => meaning(p, from, to))).size).toBe(4)
      }
    }
  })

  it('names the language being learnt in the translation', () => {
    expect(meaning(phrase(35), 'ca', 'eu')).toBe('Aprenc basc.')
    expect(meaning(phrase(34), 'eu', 'gl')).toBe('Nola esaten da hau galegoz?')
  })

  it('finds the gap even next to accented letters', () => {
    expect(fillStep(phrase(14), 'gl')).toMatchObject({ before: '', after: ' Laia?' })
    expect(orderStep(phrase(8), 'ca')).toMatchObject({ kind: 'order' })
  })
})

describe('check', () => {
  it('ignores case and punctuation, and only warns about accents', () => {
    expect(check('molt be gracies', ['Molt bé, gràcies.'])).toBe('accent')
    expect(check("  soc l'ane ", ['Soc l’Ane.'])).toBe('right')
    expect(check('Bona nit', ['Bon dia!'])).toBe('wrong')
  })

  it('accepts variants, and both genders when Basque does not tell them apart', () => {
    expect(check('Bo día', translations(phrase(2), 'ca', 'gl'))).toBe('right')
    expect(check('És el meu amic', translations(phrase(25), 'eu', 'ca'))).toBe('right')
    expect(check('És el meu amic', translations(phrase(25), 'gl', 'ca'))).toBe('wrong')
  })
})

describe('review', () => {
  const monday = new Date(2026, 11, 21, 23, 30)
  it('brings a failed phrase back the same day, then further and further away', () => {
    let c = answer(emptyCourse(), 5, false, monday)
    expect(due(c, monday)).toEqual([{ id: 5, box: 0 }])
    c = answer(c, 5, true, monday)
    expect(due(c, monday)).toEqual([])
    expect(c.cards[5].due).toBe('2026-12-22')
    c = answer(c, 5, true, new Date(2026, 11, 22))
    expect(c.cards[5].due).toBe('2026-12-25')
  })
  it('does not add phrases that were never failed', () => {
    expect(answer(emptyCourse(), 5, true, monday).cards).toEqual({})
  })
})
