import { t } from '@shared/i18n'
import type { AppSnapshot } from '@shared/types'
import { isFiller, type DefenseQuestion, type DeskReply, type DeskState, type WorkItem } from '@shared/copilot'
import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import { Markdown } from '../lib/md'
import { PoolCounter, UpgradeCard } from './CopilotDesk'
import { ErrorText } from './ui'

interface LiveSession {
  id: string
  file: string
  subject: string
  chars: number
  truncated: boolean
  expiresAt: string
}

/**
 * «🛡 Захист роботи» in Capri Cloud (thin client, owner spec 2026-12-16): the student attaches the work file, the app reads
 * it here and the server keeps its text for 90 minutes. Each answer sends only {session_id, question}; the server adds the
 * lecture notes of the subject, answers with the own Azure key or the Capri model and takes 1 request from the weekly pool.
 */
export function DefensePage({
  desk,
  snap,
  onReply,
  openStudio
}: {
  desk: DeskState
  snap: AppSnapshot
  onReply: (r: DeskReply) => void
  openStudio: () => void
}) {
  const [subjects, setSubjects] = useState<string[]>([])
  const [subject, setSubject] = useState('')
  const [session, setSession] = useState<LiveSession | null>(null)
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState<{ q: string; text: string; sources: string[] } | null>(null)
  const [questions, setQuestions] = useState<DefenseQuestion[]>([])
  const [auto, setAuto] = useState(false)
  const [works, setWorks] = useState<WorkItem[]>([])
  const [importMode, setImportMode] = useState<DeskReply['import']>()
  const [workId, setWorkId] = useState('')
  const [workTitle, setWorkTitle] = useState('')
  const [workText, setWorkText] = useState('')
  const [locked, setLocked] = useState<DeskReply | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const seen = useRef(new Set<string>())
  const sessionRef = useRef<LiveSession | null>(null)
  useEffect(() => {
    sessionRef.current = session
  }, [session])
  const f = desk.features
  const pro = desk.access.tier === 'pro'

  const run = async (key: string, fn: () => Promise<DeskReply>, done: (r: DeskReply) => void) => {
    setErr(null)
    setNote(null)
    setBusy(key)
    try {
      const r = await fn()
      onReply(r)
      if (r.status === 'cancelled') return
      if (r.status === 'locked' || r.status === 'limit') setLocked(r)
      else if (r.status === 'approved' || r.status === 'ok') done(r)
      else {
        // the server forgot the session (90 minutes, a restart without the volume): the student starts a new one
        if (r.status === 'expired' || r.status === 'not_found') setSession(null)
        setErr(r.message || t('Не получилось — попробуйте ещё раз'))
      }
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(null)
    }
  }

  // the subject list and the ready works arrive by themselves; both are optional for a defense
  useEffect(() => {
    let alive = true
    void api.copilot.subjects().then(
      (list) => alive && setSubjects(list),
      () => {}
    )
    void api.copilot.projects().then(
      (r) => {
        if (!alive || r.status !== 'approved') return
        setWorks(r.works ?? [])
        setImportMode(r.import)
      },
      () => {}
    )
    return () => {
      alive = false
    }
  }, [])

  const start = () =>
    run(
      'start',
      () => api.copilot.sessionStart(subject),
      (r) => {
        if (!r.session_id) return
        setSession({
          id: r.session_id,
          file: r.file_name ?? '',
          subject: r.subject ?? '',
          chars: r.chars ?? 0,
          truncated: !!r.truncated,
          expiresAt: r.expires_at ?? ''
        })
        setAnswer(null)
        setQuestions([])
        seen.current = new Set(snap.recentQuestions.map((q) => q.questionId))
      }
    )
  const end = () => {
    const s = session
    if (!s) return
    void run(
      'end',
      () => api.copilot.sessionEnd(s.id),
      () => {
        setSession(null)
        setAuto(false)
        setNote(t('Защита завершена — текст работы удалён с сервера'))
      }
    )
  }
  const ask = (q: string, mode: 'defense' | 'explain' | 'cue') => {
    const s = sessionRef.current
    if (!s) return Promise.resolve()
    if (isFiller(q)) {
      setErr(t('Вопрос слишком короткий — добавьте пару слов'))
      return Promise.resolve()
    }
    return run(
      mode,
      () => api.copilot.ask({ sessionId: s.id, question: q, mode }),
      (r) => setAnswer({ q, text: r.answer ?? '', sources: r.sources ?? [] })
    )
  }
  const gen = () => {
    const s = session
    if (!s) return
    void run(
      'questions',
      () => api.copilot.questions(s.id),
      (r) => setQuestions(r.questions ?? [])
    )
  }

  // Auto: every new question the local detector heard in the live session goes to the cloud suffler, one at a time
  useEffect(() => {
    if (!auto || !session || busy) return
    const next = snap.recentQuestions.find((q) => !seen.current.has(q.questionId))
    if (!next) return
    seen.current.add(next.questionId)
    if (isFiller(next.text)) return
    const id = setTimeout(() => void ask(next.text.slice(0, 600), 'defense'), 0)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, session, busy, snap.recentQuestions])

  const importWork = () =>
    run(
      'import',
      () => api.copilot.importWork(workId),
      (r) => {
        if (!r.work) return
        setWorkText(r.work.content)
        setWorkTitle(r.work.title)
        setNote(t('Работа «{name}» загружена — скопируйте её в файл или используйте как шпаргалку', { name: r.work.title }))
      }
    )
  const copy = async () => {
    const text = questions.map((q, i) => `${i + 1}. ${q.q}\n— ${q.thesis}${q.justify ? `\n  ${q.justify}` : ''}`).join('\n\n')
    await navigator.clipboard.writeText(text)
    setNote(t('Скопировано в буфер обмена'))
  }
  const pdf = () =>
    run(
      'pdf',
      () => api.copilot.pdf({ title: workTitle || session?.file || t('Подготовка к защите'), items: questions }),
      (r) => setNote(r.saved ? t('PDF сохранён: {path}', { path: r.saved }) : null)
    )

  const empty = !!desk.pool && !desk.unlimited && desk.pool.copilot_left <= 0

  return (
    <div className="col defense-page">
      <div className="row between wrap">
        <h1>{t('Защита работы')}</h1>
        <PoolCounter desk={desk} />
      </div>
      {desk.access.reason === 'free' && desk.access.message && <p className="small muted">{desk.access.message}</p>}
      {locked && <UpgradeCard text={[locked.message, locked.upgrade].filter(Boolean).join(' ')} onClose={() => setLocked(null)} />}

      <section className="card col">
        <h2>{t('Живой суфлёр')}</h2>
        {!session ? (
          <>
            <p className="small muted">
              {t(
                'Прикрепите свою работу (.pdf, .docx, .md, .txt): текст читается на этом компьютере, сервер хранит его 90 минут и добавляет конспекты выбранного предмета.'
              )}
            </p>
            <div className="row wrap">
              <select value={subject} onChange={(e) => setSubject(e.target.value)} aria-label={t('Предмет')}>
                <option value="">{t('Без предмета')}</option>
                {subjects.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
              <button className="btn primary" disabled={busy !== null} onClick={() => void start()}>
                {busy === 'start' ? t('Загружаю…') : t('▶ Старт суфлёра')}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="row between wrap">
              <span className="pill on">
                📄 {session.file}
                {session.subject ? ' · ' + session.subject : ''}
              </span>
              <button className="btn danger sm" disabled={busy === 'end'} onClick={end}>
                {t('⏹ Завершить защиту')}
              </button>
            </div>
            <p className="small faint">
              {t('Сессия активна до {time}', { time: session.expiresAt ? new Date(session.expiresAt).toLocaleTimeString() : '—' })}
              {session.truncated ? ' · ' + t('работа длинная: в контексте первые и последние 16 000 символов') : ''}
            </p>
            <label className="row small">
              <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
              {t('Отвечать на вопросы из живой сессии автоматически')}
            </label>
            <textarea
              rows={3}
              maxLength={600}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={t('Вопрос преподавателя')}
              aria-label={t('Вопрос преподавателя')}
            />
            <div className="row wrap">
              <button className="btn primary" disabled={empty || !question.trim() || busy !== null} onClick={() => void ask(question.trim(), 'defense')}>
                {busy === 'defense' ? t('Думаю…') : t('Ответить')}
              </button>
              <button className="btn" disabled={empty || !question.trim() || busy !== null} onClick={() => void ask(question.trim(), 'explain')}>
                {t('Объяснить')}
              </button>
              <button className="btn" disabled={empty || !question.trim() || busy !== null} onClick={() => void ask(question.trim(), 'cue')}>
                {(f?.cue === 'locked' ? '🔒 Start · ' : '') + t('Карточка-подсказка')}
              </button>
            </div>
            {answer && (
              <div className="card defense-answer" aria-live="polite">
                <div className="small faint">{answer.q}</div>
                <Markdown text={answer.text} />
                {answer.sources.length > 0 && <div className="small faint">📚 {answer.sources.join(' · ')}</div>}
              </div>
            )}
          </>
        )}
      </section>

      <section className="card col">
        <h2>{t('Быстрые подсказки на защите')}</h2>
        <div className="row wrap">
          <button className="btn primary" disabled={!session || empty || busy !== null} onClick={gen}>
            {busy === 'questions'
              ? t('Генерирую…')
              : (f?.questions === 'locked' ? '🔒 Start · ' : '') + t('Сгенерировать 10 вопросов преподавателя по этой работе')}
          </button>
        </div>
        {!session && <p className="small muted">{t('Сначала нажмите «Старт суфлёра» и прикрепите работу.')}</p>}
        {questions.length > 0 && (
          <>
            <ol className="defense-cues">
              {questions.map((q, i) => (
                <li key={i} className="card">
                  <b>{q.q}</b>
                  {q.thesis && <div>{q.thesis}</div>}
                  {q.justify && <div className="small muted">{q.justify}</div>}
                </li>
              ))}
            </ol>
            <div className="row wrap">
              <button className="btn sm" onClick={() => void copy()}>
                {t('Копировать')}
              </button>
              <button className="btn sm" disabled={busy !== null} onClick={() => void pdf()} title={pro ? '' : t('Доступно на Pro')}>
                {(pro ? '' : '🔒 Pro · ') + t('Шпаргалка PDF')}
              </button>
            </div>
          </>
        )}
      </section>

      <section className="card col">
        <div className="row between wrap">
          <h2>{t('Мои готовые работы')}</h2>
        </div>
        {works.length === 0 ? (
          <p className="small muted">{t('Готовых работ пока нет — решите задание в Студии, и оно появится здесь.')}</p>
        ) : (
          <div className="row wrap">
            <select value={workId} onChange={(e) => setWorkId(e.target.value)} aria-label={t('Работа')}>
              <option value="">{t('Выберите работу')}</option>
              {works.map((w) => (
                <option key={w.id} value={w.id}>
                  {`${w.title} · ${w.subject} · ${w.created_at.slice(0, 10)}`}
                </option>
              ))}
            </select>
            <button
              className="btn sm"
              disabled={!workId || busy !== null}
              onClick={() => void importWork()}
              title={importMode === 'locked' ? t('Доступно на Pro') : ''}
            >
              {importMode === 'locked' ? '🔒 Pro · ' + t('Импорт в контекст') : t('Импорт в контекст')}
            </button>
          </div>
        )}
        {workText && <textarea rows={6} readOnly value={workText} aria-label={t('Текст работы')} />}
        {desk.access.reason === 'key_invalid' && (
          <button className="btn sm" onClick={openStudio}>
            {t('Открыть Профиль')}
          </button>
        )}
      </section>
      <ErrorText text={err} />
      {note && <p className="small ok-text">{note}</p>}
    </div>
  )
}
