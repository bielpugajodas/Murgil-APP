import { useEffect, useState, useSyncExternalStore } from 'react'
import { canSpeak, onVoices, phraseClip } from './audio'
import { Bird, Icon } from './art'
import { DIALOGUE, LANGS, type Lang, NOTE_LESSON, unit } from './content'
import { lessonSteps, reviewSteps } from './exercises'
import { type State, answer, day, due, emptyCourse, load, save } from './progress'
import { type Course, Dialogue, Note, type Paused, Session } from './Session'
import { I_SPEAK, NAMES, OWN_NAME, UI, UNIT_TITLES } from './ui'

const TABS = ['mapa', 'repas', 'perfil'] as const
type Tab = (typeof TABS)[number]
type View = { kind: 'tab' } | { kind: 'lesson'; id: number } | { kind: 'review'; start: Paused }

const tabFromHash = (): Tab => TABS.find((t) => location.hash === `#${t}`) ?? 'mapa'
const watchHash = (cb: () => void) => {
  addEventListener('hashchange', cb)
  return () => removeEventListener('hashchange', cb)
}

export function App() {
  const [state, setState] = useState<State>(load)
  const [choosing, setChoosing] = useState(false)
  const [view, setView] = useState<View>({ kind: 'tab' })
  const [paused, setPaused] = useState<Record<string, Paused>>({})
  const tab = useSyncExternalStore(watchHash, tabFromHash)
  const [, voicesChanged] = useState(0)

  useEffect(() => save(state), [state])
  useEffect(() => onVoices(() => voicesChanged((n) => n + 1)), [])
  useEffect(() => {
    document.documentElement.lang = state.from ?? 'ca'
  }, [state.from])
  // Newer browsers return a promise from scrollTo, which must not reach React as a cleanup.
  useEffect(() => {
    scrollTo(0, 0)
  }, [view, tab, choosing])

  if (!state.from || !state.to || choosing) {
    return (
      <Welcome
        initial={state.from}
        onCancel={choosing ? () => setChoosing(false) : undefined}
        onChoose={(from, to) => {
          setState({ ...state, from, to })
          setChoosing(false)
        }}
      />
    )
  }

  const course: Course = { from: state.from, to: state.to }
  const key = `${course.from}-${course.to}`
  const t = UI[course.from]
  const progress = state.courses[key] ?? emptyCourse()
  const update = (change: (c: typeof progress) => typeof progress) =>
    setState((s) => ({ ...s, courses: { ...s.courses, [key]: change(s.courses[key] ?? emptyCourse()) } }))
  const report = (id: number, text: string) =>
    setState((s) => ({ ...s, reports: [...s.reports, { course: key, phrase: id, text, day: day() }] }))
  const toTab = () => setView({ kind: 'tab' })
  const finish = (id: number) => {
    update((c) => ({ ...c, done: [...new Set([...c.done, id])] }))
    toTab()
  }

  if (view.kind === 'lesson' && view.id === DIALOGUE) {
    return <Dialogue course={course} onLeave={toTab} onDone={() => finish(DIALOGUE)} />
  }
  if (view.kind === 'lesson') {
    const lesson = unit.lessons.find((l) => l.id === view.id)!
    const slot = `${key}/${view.id}`
    const forget = () => setPaused(({ [slot]: _, ...rest }) => rest)
    return (
      <Session
        key={slot}
        course={course}
        title={t.lessonDone}
        start={paused[slot] ?? { steps: lessonSteps(lesson, course.from, course.to), at: 0, asked: 0, right: 0 }}
        onMiss={(id) => update((c) => answer(c, id, false))}
        onReport={report}
        onLeave={(p) => {
          setPaused({ ...paused, [slot]: p })
          toTab()
        }}
        onDone={() => {
          forget()
          finish(view.id)
        }}
      />
    )
  }
  if (view.kind === 'review') {
    return (
      <Session
        course={course}
        title={t.reviewDone}
        start={view.start}
        onMiss={(id) => update((c) => answer(c, id, false))}
        onHit={(id) => update((c) => answer(c, id, true))}
        onReport={report}
        onLeave={toTab}
        onDone={toTab}
      />
    )
  }

  const cards = due(progress)
  return (
    <div className={`shell ${tab}`}>
      <header className="top">
        <span className="brand">Murgil</span>
        <button type="button" className="course" onClick={() => setChoosing(true)} aria-label={`${t.changeCourse}: ${OWN_NAME[course.to]}`}>
          {OWN_NAME[course.to]}
        </button>
      </header>
      {tab === 'mapa' && <Map course={course} done={progress.done} started={(id) => `${key}/${id}` in paused} onOpen={(id) => setView({ kind: 'lesson', id })} />}
      {tab === 'repas' && (
        <main className="page">
          <h1>{t.review}</h1>
          {cards.length ? (
            <>
              <p className="figure">
                <strong>{cards.length}</strong> {cards.length === 1 ? t.dueOne : t.dueToday}
              </p>
              <button
                type="button"
                className="main"
                onClick={() => setView({ kind: 'review', start: { steps: reviewSteps(cards.slice(0, 15), course.from, course.to), at: 0, asked: 0, right: 0 } })}
              >
                {t.reviewNow}
              </button>
            </>
          ) : (
            <>
              <Bird className="bird" />
              <p className="lead">{t.nothingDue}</p>
            </>
          )}
          <p>{t.reviewHow}</p>
          <Note course={course} />
        </main>
      )}
      {tab === 'perfil' && <Profile state={state} course={course} />}
      <nav>
        {TABS.map((name) => (
          <a key={name} href={`#${name}`} aria-current={tab === name ? 'page' : undefined}>
            <Icon name={name === 'mapa' ? 'map' : name === 'repas' ? 'review' : 'profile'} />
            {name === 'mapa' ? t.map : name === 'repas' ? t.review : t.profile}
            {name === 'repas' && cards.length > 0 && <b>{cards.length}</b>}
          </a>
        ))}
      </nav>
    </div>
  )
}

function Welcome({ initial, onChoose, onCancel }: { initial?: Lang; onChoose: (from: Lang, to: Lang) => void; onCancel?: () => void }) {
  const [from, setFrom] = useState<Lang>()
  const t = UI[from ?? initial ?? 'ca']
  return (
    <main className="welcome">
      <div className="surface">
        <h1>Murgil</h1>
        <Bird className="bird" />
      </div>
      <div className="deep">
        {from ? (
          <>
            <h2 lang={from}>{t.learnQuestion}</h2>
            {LANGS.filter((l) => l !== from).map((to) => (
              <button type="button" className="pick" key={to} onClick={() => onChoose(from, to)}>
                {OWN_NAME[to]}
                {OWN_NAME[to].toLowerCase() !== NAMES[from][to] && <small lang={from}>{NAMES[from][to]}</small>}
              </button>
            ))}
            <button type="button" className="quiet" onClick={() => setFrom(undefined)}>
              <Icon name="back" /> {t.back}
            </button>
          </>
        ) : (
          <>
            {LANGS.map((l) => (
              <button type="button" className="pick" key={l} lang={l} onClick={() => setFrom(l)}>
                {I_SPEAK[l]}
              </button>
            ))}
            {onCancel && (
              <button type="button" className="quiet" onClick={onCancel}>
                <Icon name="back" /> {t.back}
              </button>
            )}
          </>
        )}
      </div>
    </main>
  )
}

function Map({ course, done, started, onOpen }: { course: Course; done: number[]; started: (id: number) => boolean; onOpen: (id: number) => void }) {
  const t = UI[course.from]
  const titles = UNIT_TITLES[course.from]
  const stops = [...unit.lessons.map((l) => ({ id: l.id, title: l.title[course.from] })), { id: DIALOGUE, title: t.dialogue }]
  const current = stops.find((s) => !done.includes(s.id))?.id
  return (
    <main className="sea">
      <div className="sky">
        <p>{t.courseName}</p>
        <h1>
          1. {titles[0]}
        </h1>
      </div>
      <div className="water">
        <ol className="dive">
          {stops.map((s) => {
            const isDone = done.includes(s.id)
            return (
              <li key={s.id} className={isDone ? 'done' : s.id === current ? 'current' : ''}>
                {s.id === current && <Bird className="bird" />}
                <button type="button" onClick={() => onOpen(s.id)}>
                  <span className="buoy">{isDone ? <Icon name="check" /> : s.id === DIALOGUE ? <Icon name="talk" /> : s.id}</span>
                  <span>
                    <strong>{s.title}</strong>
                    <small>{isDone ? t.again : started(s.id) ? t.resume : s.id === current ? t.start : s.id === DIALOGUE ? '' : `${t.lesson} ${s.id}`}</small>
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
        <h2>{t.soon}</h2>
        <ol className="later" start={2}>
          {titles.slice(1).map((title) => (
            <li key={title}>{title}</li>
          ))}
        </ol>
        <p className="small">{t.draft}</p>
      </div>
    </main>
  )
}

function Profile({ state, course }: { state: State; course: Course }) {
  const t = UI[course.from]
  const [copied, setCopied] = useState(false)
  const list = state.reports.map((r) => `${r.day} · ${r.course} · ${r.phrase || NOTE_LESSON + ' (nota)'} · ${r.text}`).join('\n')
  const clips = canSpeakAll(course.to)
  return (
    <main className="page">
      <h1>{t.profile}</h1>
      <div className="courses">
        {LANGS.flatMap((from) => LANGS.map((to) => ({ from, to })))
          .filter(({ from, to }) => state.courses[`${from}-${to}`] || (from === course.from && to === course.to))
          .map(({ from, to }) => {
            const c = state.courses[`${from}-${to}`] ?? emptyCourse()
            return (
              <section key={from + to}>
                <h2>
                  {OWN_NAME[to]} <small>({OWN_NAME[from]})</small>
                </h2>
                <p className="figure">
                  <strong>
                    {c.done.length}/{DIALOGUE}
                  </strong>{' '}
                  {t.lessonsDone}
                </p>
                <p className="figure">
                  <strong>{Object.keys(c.cards).length}</strong> {t.inReview}
                </p>
              </section>
            )
          })}
      </div>
      <h2>{t.reports}</h2>
      {list ? (
        <>
          <textarea id="reports" readOnly rows={Math.min(8, state.reports.length + 1)} value={list} aria-label={t.reports} />
          <button
            type="button"
            className="second"
            onClick={() =>
              navigator.clipboard.writeText(list).then(
                () => setCopied(true),
                () => document.querySelector<HTMLTextAreaElement>('#reports')?.select(),
              )
            }
          >
            {copied ? t.copied : t.copy}
          </button>
        </>
      ) : (
        <p>{t.noReports}</p>
      )}
      <h2>{t.credits}</h2>
      {clips ? <p>{t.deviceVoice}</p> : <p>{t.noVoice}</p>}
      <p>{t.storage}</p>
      <p>{t.draft}</p>
    </main>
  )
}

const canSpeakAll = (lang: Lang): boolean => unit.phrases.every((p) => canSpeak(lang, phraseClip(p.id)))
