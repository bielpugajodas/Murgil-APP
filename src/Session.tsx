import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { canSpeak, lineClip, phraseClip, speak, stop } from './audio'
import { type Verdict, check } from './check'
import { type Lang, type Phrase, meaning, translations, unit } from './content'
import { type Step, shuffle } from './exercises'
import { Bird, Icon } from './art'
import { type Strings, UI } from './ui'

export interface Course {
  from: Lang
  to: Lang
}

export interface Paused {
  steps: Step[]
  at: number
  /** Exercises answered, and answered right first time. */
  asked: number
  right: number
}

const keyOf = (course: Course): string => `${course.from}-${course.to}`

function Speaker({ lang, clip, text, t, big }: { lang: Lang; clip: string; text: string; t: Strings; big?: boolean }) {
  if (!canSpeak(lang, clip)) return null
  return (
    <span className="speakers">
      <button type="button" className={big ? 'speak big' : 'speak'} aria-label={t.listen} onClick={() => speak(lang, clip, text)}>
        <Icon name="sound" />
      </button>
      {big && (
        <button type="button" className="quiet" onClick={() => speak(lang, clip, text, true)}>
          {t.slow}
        </button>
      )}
    </span>
  )
}

const rich = (s: string): ReactNode[] =>
  s.split('*').map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part))

export function Note({ course }: { course: Course }) {
  const note = unit.notes[keyOf(course)]
  return (
    <div className="note">
      <h2>{note.title}</h2>
      {note.body.map((p) => (
        <p key={p}>{rich(p)}</p>
      ))}
    </div>
  )
}

interface ExerciseProps<K extends Step['kind']> {
  step: Extract<Step, { kind: K }>
  course: Course
  t: Strings
  /** Set once the answer has been given. */
  verdict?: Verdict
  onAnswer: (verdict: Verdict, solution: string, phrase: Phrase) => void
}

/** Buttons with one right answer: listening and gap exercises. */
function Options({ options, answer, lang, verdict, onPick }: { options: string[]; answer: string; lang: Lang; verdict?: Verdict; onPick: (o: string) => void }) {
  const [picked, setPicked] = useState<string>()
  return (
    <div className="options" lang={lang}>
      {options.map((o) => (
        <button
          type="button"
          key={o}
          disabled={Boolean(verdict)}
          className={verdict && o === answer ? 'option is-right' : verdict && o === picked ? 'option is-wrong' : 'option'}
          onClick={() => {
            setPicked(o)
            onPick(o)
          }}
        >
          {o}
        </button>
      ))}
    </div>
  )
}

function Listen({ step, course, t, verdict, onAnswer }: ExerciseProps<'listen'>) {
  const { phrase: p } = step
  const clip = phraseClip(p.id)
  const heard = canSpeak(course.to, clip)
  const answer = meaning(p, course.from, course.to)
  useEffect(() => {
    speak(course.to, clip, p[course.to])
  }, [course.to, clip, p])
  return (
    <>
      <h2>{heard ? t.listenPick : t.readPick}</h2>
      <div className="prompt">
        <Speaker lang={course.to} clip={clip} text={p[course.to]} t={t} big />
        {(!heard || verdict) && (
          <p className="phrase" lang={course.to}>
            {p[course.to]}
          </p>
        )}
        {!heard && <p className="small">{t.noVoice}</p>}
      </div>
      <Options options={step.options} answer={answer} lang={course.from} verdict={verdict} onPick={(o) => onAnswer(o === answer ? 'right' : 'wrong', answer, p)} />
    </>
  )
}

function Fill({ step, course, t, verdict, onAnswer }: ExerciseProps<'fill'>) {
  const { phrase: p, answer } = step
  return (
    <>
      <h2>{t.fill}</h2>
      <div className="prompt">
        <p className="phrase" lang={course.to}>
          {step.before}
          <span className={verdict ? 'gap filled' : 'gap'}>{verdict ? answer : '\u2060'}</span>
          {step.after}
        </p>
        <p lang={course.from}>{meaning(p, course.from, course.to)}</p>
      </div>
      <Options options={step.options} answer={answer} lang={course.to} verdict={verdict} onPick={(o) => onAnswer(o === answer ? 'right' : 'wrong', p[course.to], p)} />
    </>
  )
}

function Order({ step, course, t, verdict, onAnswer }: ExerciseProps<'order'>) {
  const [chosen, setChosen] = useState<number[]>([])
  const { phrase: p, tiles } = step
  const accepted = translations(p, course.from, course.to)
  const answer = () => onAnswer(check(chosen.map((i) => tiles[i]).join(' '), accepted), p[course.to], p)
  return (
    <>
      <h2>{t.order}</h2>
      <div className="prompt">
        <p className="phrase" lang={course.from}>
          {meaning(p, course.from, course.to)}
        </p>
      </div>
      <div className="built" lang={course.to}>
        {chosen.map((i) => (
          <button type="button" className="tile" key={i} disabled={Boolean(verdict)} onClick={() => setChosen(chosen.filter((c) => c !== i))}>
            {tiles[i]}
          </button>
        ))}
      </div>
      <div className="tiles" lang={course.to}>
        {tiles.map((w, i) => (
          <button type="button" className="tile" key={i} disabled={Boolean(verdict) || chosen.includes(i)} onClick={() => setChosen([...chosen, i])}>
            {w}
          </button>
        ))}
      </div>
      {!verdict && (
        <button type="button" className="main" disabled={!chosen.length} onClick={answer}>
          {t.check}
        </button>
      )}
    </>
  )
}

function Write({ step, course, t, verdict, onAnswer }: ExerciseProps<'write'>) {
  const [text, setText] = useState('')
  const { phrase: p } = step
  const send = (e: FormEvent) => {
    e.preventDefault()
    if (text.trim() && !verdict) onAnswer(check(text, translations(p, course.from, course.to)), p[course.to], p)
  }
  return (
    <form onSubmit={send}>
      <h2>{t.write}</h2>
      <div className="prompt">
        <p className="phrase" lang={course.from}>
          {meaning(p, course.from, course.to)}
        </p>
      </div>
      <input
        id="answer"
        lang={course.to}
        aria-label={t.writeHere}
        placeholder={t.writeHere}
        value={text}
        readOnly={Boolean(verdict)}
        onChange={(e) => setText(e.target.value)}
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        autoFocus
      />
      {!verdict && (
        <button type="submit" className="main" disabled={!text.trim()}>
          {t.check}
        </button>
      )}
    </form>
  )
}

function Match({ step, course, t, onAnswer, onMiss }: Omit<ExerciseProps<'match'>, 'verdict'> & { onMiss: (p: Phrase) => void }) {
  const [sides] = useState(() => [shuffle(step.phrases), shuffle(step.phrases)])
  const [held, setHeld] = useState<{ side: number; phrase: Phrase }>()
  const [paired, setPaired] = useState<number[]>([])
  const [missed, setMissed] = useState<number[]>([])
  const [clean, setClean] = useState(true)

  const tap = (side: number, p: Phrase) => {
    setMissed([])
    if (side === 1) speak(course.to, phraseClip(p.id), p[course.to])
    if (!held || held.side === side) return setHeld({ side, phrase: p })
    setHeld(undefined)
    if (held.phrase === p) {
      const now = [...paired, p.id]
      setPaired(now)
      if (now.length === step.phrases.length) onAnswer(clean ? 'right' : 'wrong', '', p)
      return
    }
    setClean(false)
    setMissed([held.phrase.id, p.id])
    onMiss(side === 1 ? held.phrase : p)
  }

  return (
    <>
      <h2>{t.match}</h2>
      <div className="match">
        {sides.map((list, side) => (
          <div key={side} lang={side ? course.to : course.from}>
            {list.map((p) => (
              <button
                type="button"
                key={p.id}
                disabled={paired.includes(p.id)}
                aria-pressed={held?.side === side && held.phrase === p}
                className={paired.includes(p.id) ? 'option is-right' : missed.includes(p.id) ? 'option is-wrong' : 'option'}
                onClick={() => tap(side, p)}
              >
                {side ? p[course.to] : meaning(p, course.from, course.to)}
              </button>
            ))}
          </div>
        ))}
      </div>
    </>
  )
}

function Learn({ phrase: p, course, t }: { phrase: Phrase; course: Course; t: Strings }) {
  const clip = phraseClip(p.id)
  useEffect(() => {
    speak(course.to, clip, p[course.to])
  }, [course.to, clip, p])
  return (
    <>
      <h2>{t.newPhrase}</h2>
      <div className="prompt learn">
        <p className="phrase huge" lang={course.to}>
          {p[course.to]}
        </p>
        <p className="means" lang={course.from}>
          {meaning(p, course.from, course.to)}
        </p>
        <Speaker lang={course.to} clip={clip} text={p[course.to]} t={t} big />
      </div>
    </>
  )
}

interface SessionProps {
  course: Course
  start: Paused
  title: string
  onMiss: (id: number) => void
  /** Only for reviews: the phrase was remembered. */
  onHit?: (id: number) => void
  onReport: (id: number, text: string) => void
  onLeave: (paused: Paused) => void
  onDone: () => void
}

export function Session({ course, start, title, onMiss, onHit, onReport, onLeave, onDone }: SessionProps) {
  const t = UI[course.from]
  const [run, setRun] = useState(start)
  const [result, setResult] = useState<{ verdict: Verdict; solution: string }>()
  const [reported, setReported] = useState(false)
  // Steps from this index on are repeats of failed ones and do not count twice.
  const [planned] = useState(start.steps.length)
  const next = useRef<HTMLButtonElement>(null)
  const step = run.steps[run.at]

  useEffect(() => stop, [])
  useEffect(() => {
    if (result || step?.kind === 'learn' || step?.kind === 'note') next.current?.focus({ preventScroll: true })
  }, [result, step])

  if (!step) {
    return (
      <main className="finish">
        <Bird className="bird" />
        <h1>{title}</h1>
        <p className="score">
          <strong>
            {run.right}/{run.asked}
          </strong>{' '}
          {t.firstTry}
        </p>
        <button type="button" className="main" onClick={onDone}>
          {t.toMap}
        </button>
      </main>
    )
  }

  const answer = (verdict: Verdict, solution: string, p: Phrase) => {
    const good = verdict !== 'wrong'
    setResult({ verdict, solution })
    if (good) onHit?.(p.id)
    // Matching reports each missed pair as it happens.
    else if (step.kind !== 'match') onMiss(p.id)
    if (step.kind !== 'listen' && step.kind !== 'match') speak(course.to, phraseClip(p.id), p[course.to])
    setRun({
      ...run,
      steps: good || step.kind === 'match' ? run.steps : [...run.steps, step],
      asked: run.asked + (run.at < planned ? 1 : 0),
      right: run.right + (good && run.at < planned ? 1 : 0),
    })
  }
  const advance = () => {
    stop()
    setResult(undefined)
    setReported(false)
    setRun({ ...run, at: run.at + 1 })
  }
  const report = () => {
    const phrases = step.kind === 'match' ? step.phrases : step.kind === 'note' ? [] : [step.phrase]
    if (!phrases.length) onReport(0, unit.notes[keyOf(course)].title)
    for (const p of phrases) onReport(p.id, `${meaning(p, course.from, course.to)} / ${p[course.to]}`)
    setReported(true)
  }

  const shared = { course, t, verdict: result?.verdict, onAnswer: answer }
  const passive = step.kind === 'learn' || step.kind === 'note'
  return (
    <main className="session">
      <header>
        <button type="button" className="round" aria-label={t.close} onClick={() => onLeave(result ? { ...run, at: run.at + 1 } : run)}>
          <Icon name="close" />
        </button>
        <progress max={run.steps.length} value={run.at + (result ? 1 : 0)} aria-label={title} />
        <button type="button" className="round" aria-label={t.report} title={t.report} disabled={reported} onClick={report}>
          <Icon name={reported ? 'check' : 'flag'} />
        </button>
      </header>
      <section className="exercise" key={run.at}>
        {step.kind === 'note' && (
          <>
            <p className="kicker">{t.note}</p>
            <Note course={course} />
          </>
        )}
        {step.kind === 'learn' && <Learn phrase={step.phrase} course={course} t={t} />}
        {step.kind === 'listen' && <Listen step={step} {...shared} />}
        {step.kind === 'match' && <Match step={step} {...shared} onMiss={(p) => onMiss(p.id)} />}
        {step.kind === 'order' && <Order step={step} {...shared} />}
        {step.kind === 'fill' && <Fill step={step} {...shared} />}
        {step.kind === 'write' && <Write step={step} {...shared} />}
      </section>
      <footer className={result ? `answered ${result.solution ? result.verdict : 'right'}` : ''} aria-live="polite">
        {reported && <p className="small">{t.reported}</p>}
        {result && (
          <p>
            <strong>{result.verdict === 'right' || !result.solution ? t.right : result.verdict === 'accent' ? t.accent : t.wrong}</strong>
            {result.verdict !== 'right' && <span lang={step.kind === 'listen' ? course.from : course.to}> {result.solution}</span>}
          </p>
        )}
        {(result || passive) && (
          <button type="button" className="main" ref={next} onClick={advance}>
            {t.next}
          </button>
        )}
      </footer>
    </main>
  )
}

/** First the whole conversation, then the learner answers as Ane. */
export function Dialogue({ course, onLeave, onDone }: { course: Course; onLeave: () => void; onDone: () => void }) {
  const t = UI[course.from]
  const lines = unit.dialogue
  const [acting, setActing] = useState(false)
  const [shown, setShown] = useState(1)
  const [miss, setMiss] = useState<string>()
  const [reading, setReading] = useState(-1)
  // A new reading, or leaving, ends the one before.
  const turn = useRef(0)
  const end = useRef<HTMLDivElement>(null)

  const hush = () => {
    turn.current++
    stop()
  }
  useEffect(() => hush, [])
  useEffect(() => {
    if (acting) end.current?.scrollIntoView({ block: 'end' })
  }, [acting, shown])

  const read = (i: number) => speak(course.to, lineClip(i), lines[i][course.to])
  const playAll = async () => {
    const mine = ++turn.current
    for (let i = 0; i < lines.length; i++) {
      setReading(i)
      await read(i)
      if (mine !== turn.current) return
    }
    setReading(-1)
  }
  const spoken = lines.some((_, i) => canSpeak(course.to, lineClip(i)))
  const upcoming = acting ? lines[shown] : undefined
  const [options, setOptions] = useState<string[]>([])
  useEffect(() => {
    if (upcoming?.who !== 'Ane') return
    const others = lines.filter((l) => l.who === 'Ane' && l !== upcoming).map((l) => l[course.to])
    setOptions(shuffle([upcoming[course.to], ...shuffle(others).slice(0, 2)]))
  }, [upcoming, lines, course.to])

  const say = async (option: string) => {
    if (!upcoming) return
    if (option !== upcoming[course.to]) return setMiss(option)
    setMiss(undefined)
    // The others answer until it is Ane's turn again.
    const mine = ++turn.current
    let i = shown
    do {
      setShown(i + 1)
      await read(i)
      i++
    } while (mine === turn.current && i < lines.length && lines[i].who !== 'Ane')
  }
  const visible = acting ? lines.slice(0, shown) : lines
  const finished = acting && shown >= lines.length
  return (
    <main className="session">
      <header>
        <button type="button" className="round" aria-label={t.close} onClick={onLeave}>
          <Icon name="close" />
        </button>
        <h1>{acting ? t.yourTurn : t.dialogueListen}</h1>
      </header>
      <section className="exercise">
        {!acting && spoken && (
          <button type="button" className="second" disabled={reading >= 0} onClick={playAll}>
            <Icon name="sound" /> {t.playAll}
          </button>
        )}
        <ol className="talk">
          {visible.map((l, i) => (
            <li key={i} className={[l.who === 'Ane' ? 'me' : '', reading === i ? 'now' : ''].join(' ')}>
              <strong>{l.who}</strong>
              <p lang={course.to}>{l[course.to]}</p>
              {!acting && (
                <p className="small" lang={course.from}>
                  {l[course.from]}
                </p>
              )}
              <Speaker lang={course.to} clip={lineClip(i)} text={l[course.to]} t={t} />
            </li>
          ))}
        </ol>
        {upcoming?.who === 'Ane' && (
          <>
            <h2>{t.pickLine}</h2>
            <div className="options" lang={course.to}>
              {options.map((o) => (
                <button type="button" key={o} className={o === miss ? 'option is-wrong' : 'option'} onClick={() => say(o)}>
                  {o}
                </button>
              ))}
            </div>
            <p aria-live="polite">{miss && t.tryAgain}</p>
          </>
        )}
        <div ref={end} />
      </section>
      <footer className={finished ? 'answered right' : ''}>
        {finished && (
          <p>
            <strong>{t.unitDone}</strong>
          </p>
        )}
        {!acting && (
          <button
            type="button"
            className="main"
            onClick={() => {
              hush()
              setReading(-1)
              setActing(true)
              read(0)
            }}
          >
            {t.yourTurn}
          </button>
        )}
        {finished && (
          <button type="button" className="main" onClick={onDone}>
            {t.toMap}
          </button>
        )}
      </footer>
    </main>
  )
}
