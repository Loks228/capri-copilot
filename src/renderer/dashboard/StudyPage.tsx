import { t, tk } from '@shared/i18n'
import { useEffect, useRef, useState, type DragEvent } from 'react'
import type { AppSnapshot, ImportReport, KnowledgeDoc, Profile } from '@shared/types'
import { api } from '../lib/api'
import { useAsync } from '../lib/hooks'
import { AcademyCard } from './AcademyCard'
import type { Ctx } from './App'
import { ContextGauge, ErrorText, fmtTokens } from './ui'
import { useWorkspaces, WorkspacesCard } from './Workspaces'

export const STYLE_LABEL: Record<Profile['style'], string> = {
  short: tk('Максимально коротко'),
  natural: tk('Естественно'),
  academic: tk('Академично'),
  simple: tk('Очень простыми словами')
}

const SAVE_DELAY_MS = 600

/** The assignment box saves itself shortly after typing stops, and when the page closes. */
function useAutosave(courseId: string | undefined, initial: string, save: (id: string, text: string) => Promise<void>) {
  const [text, setText] = useState(initial)
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle')
  const pending = useRef<{ id: string; text: string } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const flush = () => {
    clearTimeout(timer.current)
    const p = pending.current
    pending.current = null
    if (!p) return
    setState('saving')
    void save(p.id, p.text).then(() => setState('saved'))
  }

  // The saved text replaces the box only when no newer edit is on its way (it lags behind typing by up to SAVE_DELAY_MS).
  useEffect(() => {
    if (pending.current) return
    setText(initial)
    setState('idle')
  }, [courseId, initial])
  // Switching the course or leaving the page must not lose the last keystrokes.
  useEffect(() => flush, [courseId]) // eslint-disable-line react-hooks/exhaustive-deps

  const change = (v: string) => {
    setText(v)
    if (!courseId) return
    pending.current = { id: courseId, text: v }
    clearTimeout(timer.current)
    timer.current = setTimeout(flush, SAVE_DELAY_MS)
  }
  return { text, change, state }
}

export function StudyPage({ ctx, snap }: { ctx: Ctx; snap: AppSnapshot }) {
  const [courses, reloadCourses] = useWorkspaces(ctx, snap)
  const course = courses?.find((p) => p.id === ctx.settings.activeProfileId) ?? courses?.[0]
  const [docs, reloadDocs] = useAsync(() => (course ? api.knowledge.list(course.id) : Promise.resolve([])), [course?.id, snap.context.files, snap.context.tokens])
  // Edits of the answer style and notes; switching to another workspace shows that one as saved.
  const [edit, setDraft] = useState<Profile | null>(null)
  const draft = edit && edit.id === course?.id ? edit : (course ?? null)
  const [err, setErr] = useState<string | null>(null)
  const [report, setReport] = useState<ImportReport | null>(null)
  const [busy, setBusy] = useState(false)
  const [paste, setPaste] = useState<{ name: string; text: string } | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const [over, setOver] = useState(false)
  const [saved, setSaved] = useState(false)
  const assignment = useAutosave(course?.id, course?.assignment ?? '', (id, text) => api.profiles.setAssignment(id, text))

  if (!courses || !course || !draft) return null

  const run = async (op: () => Promise<ImportReport | null>) => {
    setErr(null)
    setBusy(true)
    try {
      const r = await op()
      if (r) setReport(r)
      reloadDocs()
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setOver(false)
    const files = Array.from(e.dataTransfer.files)
    if (files.length) void run(() => api.knowledge.importDropped(course.id, files))
  }

  const save = async () => {
    await api.profiles.update(course.id, { style: draft.style, notes: draft.notes })
    setSaved(true)
    setTimeout(() => setSaved(false), 1500)
    reloadCourses()
  }

  return (
    <div className="page col" style={{ gap: 16 }}>
      <div className="row wrap">
        <h1>{t('Учебный контекст')}</h1>
        <span className="muted ws-current grow" title={course.name}>
          · {course.name}
        </span>
        <button className="btn sm" onClick={() => ctx.go('drill')}>
          {t('🎯 Прогон перед защитой')}
        </button>
      </div>

      <WorkspacesCard ctx={ctx} snap={snap} workspaces={courses} reload={reloadCourses} />

      <section className="card col">
        <div className="row between">
          <h2>{t('Задание / методичка / вопросы к модулю')}</h2>
          <span className="small faint" aria-live="polite">
            {assignment.state === 'saving' ? t('Сохраняю…') : assignment.state === 'saved' ? t('Сохранено') : ''}
          </span>
        </div>
        <textarea
          className="input assignment"
          value={assignment.text}
          onChange={(e) => assignment.change(e.target.value)}
          placeholder={t('Вставьте условие лабораторной, вариант, требования из методички или список вопросов к модулю. Этот текст попадает в каждый ответ целиком.')}
          aria-label={t('Задание / методичка / вопросы к модулю')}
        />
      </section>

      <section
        className={`card col dropzone ${over ? 'over' : ''}`}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
      >
        <div className="row between wrap">
          <h2>{t('Материалы: код, отчёты, конспекты')}</h2>
          <div className="row wrap">
            <button className="btn sm primary" disabled={busy} onClick={() => void run(() => api.knowledge.import(course.id))}>
              {t('Добавить файлы')}
            </button>
            <button className="btn sm" disabled={busy} onClick={() => void run(() => api.knowledge.importFolder(course.id))}>
              {t('Добавить папку')}
            </button>
            <button className="btn sm ghost" disabled={busy} onClick={() => setPaste({ name: '', text: '' })}>
              {t('Вставить текст')}
            </button>
          </div>
        </div>
        <ContextGauge stats={snap.context} />
        <div className="small muted">
          {t(
            'Перетащите сюда файлы или папку проекта. Код: .py .js .ts .jsx .tsx .cpp .c .h .java .cs .go .rs .sql .html .css .sh и другие; документы: PDF, DOCX, TXT, MD. Всё читается на этом компьютере; папки node_modules, .git, build и файлы с ключами пропускаются.'
          )}
        </div>
        {busy && <div className="small muted">{t('Импорт…')}</div>}
        <ErrorText text={err} />
        {report && <ImportSummary report={report} onClose={() => setReport(null)} />}
        {paste && (
          <div className="col">
            <input className="input" value={paste.name} onChange={(e) => setPaste({ ...paste, name: e.target.value })} placeholder={t('Название (например, «Лекция 5 — графы»)')} />
            <textarea
              className="input"
              style={{ minHeight: 160 }}
              value={paste.text}
              onChange={(e) => setPaste({ ...paste, text: e.target.value })}
              placeholder={t('Вставьте конспект, отчёт или код')}
            />
            <div className="row">
              <button
                className="btn primary sm"
                disabled={!paste.text.trim()}
                onClick={async () => {
                  try {
                    await api.knowledge.addText(course.id, paste.name.trim() || t('Текст'), paste.text)
                    setPaste(null)
                    reloadDocs()
                  } catch (e) {
                    setErr((e as Error).message)
                  }
                }}
              >
                {t('Добавить')}
              </button>
              <button className="btn sm ghost" onClick={() => setPaste(null)}>
                {t('Отмена')}
              </button>
            </div>
          </div>
        )}
        {docs?.length ? (
          <div className="col" style={{ gap: 0 }}>
            {docs.map((d) => (
              <DocRow
                key={d.id}
                doc={d}
                onRemove={async () => {
                  await api.knowledge.remove(d.id)
                  reloadDocs()
                }}
              />
            ))}
          </div>
        ) : (
          <div className="banner small">{t('Материалов пока нет. Без них ответы будут общими: факты о вашей работе не придумываются.')}</div>
        )}
        <div className="row">
          <span className="grow" />
          {confirmClear ? (
            <>
              <span className="small">{t('Удалить все файлы, задание и заметки этого профиля?')}</span>
              <button
                className="btn danger sm"
                onClick={async () => {
                  setConfirmClear(false)
                  await api.knowledge.clear(course.id)
                  setReport(null)
                  reloadCourses()
                  reloadDocs()
                }}
              >
                {t('Да, очистить')}
              </button>
              <button className="btn ghost sm" onClick={() => setConfirmClear(false)}>
                {t('Отмена')}
              </button>
            </>
          ) : (
            <button className="btn ghost sm danger" disabled={!docs?.length && !assignment.text && !course.notes} onClick={() => setConfirmClear(true)}>
              {t('Очистить контекст')}
            </button>
          )}
        </div>
      </section>

      <AcademyCard courseId={course.id} docNames={new Set((docs ?? []).map((d) => d.name))} onAdded={reloadDocs} />

      <section className="card col">
        <h2>{t('Стиль ответов и заметки')}</h2>
        <label className="field" style={{ maxWidth: 360 }}>
          <span>{t('Стиль подачи')}</span>
          <select className="input" value={draft.style} onChange={(e) => setDraft({ ...draft, style: e.target.value as Profile['style'] })}>
            {Object.entries(STYLE_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {t(v)}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{t('Заметки (факты, которые вы подтверждаете: вариант, версия языка, что сделали сами)')}</span>
          <textarea
            className="input"
            value={draft.notes}
            onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
            placeholder={t('Например: вариант 7; Python 3.12; сортировку слиянием писал сам, тесты — pytest')}
          />
        </label>
        <div className="row">
          <button className="btn primary" onClick={() => void save()}>
            {t('Сохранить')}
          </button>
          {saved && <span className="small muted">{t('Сохранено')}</span>}
        </div>
      </section>
    </div>
  )
}

function DocRow({ doc, onRemove }: { doc: KnowledgeDoc; onRemove: () => void }) {
  return (
    <div className="row small doc-row">
      <span className="chip" title={doc.lang}>
        {doc.kind === 'code' ? t('код') : t('документ')} · {doc.lang}
      </span>
      <span className="grow mono doc-name" title={doc.name}>
        {doc.name}
      </span>
      <span className="faint">{t('{n} стр.', { n: doc.lines })}</span>
      <span className="faint">~{fmtTokens(doc.tokens)}</span>
      <button className="btn ghost sm danger" onClick={onRemove} aria-label={t('Удалить {name}', { name: doc.name })}>
        ✕
      </button>
    </div>
  )
}

function ImportSummary({ report, onClose }: { report: ImportReport; onClose: () => void }) {
  const ok = report.added.length > 0
  return (
    <div className={`banner small col ${report.skipped.length || report.truncated ? 'warn' : ok ? 'ok' : ''}`} style={{ gap: 4 }}>
      <div className="row between">
        <b>{t('Добавлено файлов: {added}. Пропущено: {skipped}.', { added: report.added.length, skipped: report.skipped.length })}</b>
        <button className="btn ghost sm" onClick={onClose} aria-label={t('Закрыть')}>
          ✕
        </button>
      </div>
      {report.truncated && <div>{t('В папке больше файлов, чем можно импортировать за раз (300 файлов, 60 МБ): добавлены первые.')}</div>}
      {report.skipped.slice(0, 12).map((s) => (
        <div key={s.name} className="faint">
          {s.name} — {s.reason}
        </div>
      ))}
      {report.skipped.length > 12 && <div className="faint">{t('…и ещё {n}', { n: report.skipped.length - 12 })}</div>}
      {report.warnings.map((w) => (
        <div key={w}>{w}</div>
      ))}
    </div>
  )
}
