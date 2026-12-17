import { DRILL_LEVEL_LABEL, drillMarkdown } from '@shared/drill'
import { ENDONYM } from '@shared/endonyms'
import { t } from '@shared/i18n'
import { MODE_ICON, MODE_LABEL } from '@shared/modes'
import type { AppSnapshot, Drill } from '@shared/types'
import { useEffect, useState } from 'react'
import { api, km } from '../lib/api'
import { useAsync } from '../lib/hooks'
import { Markdown } from '../lib/md'
import type { Ctx } from './App'
import { ErrorText, fmtDate } from './ui'

// The pre-defense drill («🎯 Прогнати по питаннях викладача»): the questions the professor is most likely to ask about
// the open workspace, from basic to tricky. Each answer stays folded until the student has tried to answer alone.

const NONE: ReadonlySet<number> = new Set()

/** Whole seconds since `since`, ticking once a second while it is set. */
function useElapsed(since: number | null): number {
  const [tick, setTick] = useState<{ since: number | null; s: number }>({ since: null, s: 0 })
  useEffect(() => {
    if (since === null) return
    const id = setInterval(() => setTick({ since, s: Math.max(0, Math.round((Date.now() - since) / 1000)) }), 1000)
    return () => clearInterval(id)
  }, [since])
  return tick.since === since ? tick.s : 0
}

export function DrillPage({ ctx, snap }: { ctx: Ctx; snap: AppSnapshot }) {
  // The main process says when a drill starts or ends, also one started before this page was opened.
  const [pushed, setPushed] = useState(0)
  useEffect(() => km.onDrill(() => setPushed((n) => n + 1)), [])
  const { activeProfileId, defenseMode, answerLang } = ctx.settings
  const [view, reload, loadErr] = useAsync(() => api.drill.get(), [activeProfileId, defenseMode, answerLang, snap.context.files, snap.context.tokens, pushed])
  const [starting, setStarting] = useState<number | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [open, setOpen] = useState<{ at: number; items: ReadonlySet<number> }>({ at: 0, items: NONE })
  const [copied, setCopied] = useState(false)

  const busy = view?.busy ?? (starting === null ? null : { profileId: activeProfileId, startedAt: starting })
  const elapsed = useElapsed(busy?.startedAt ?? null)
  const live = !!snap.sessionId
  if (!view) return <ErrorText text={loadErr} />
  const drill = view.drill
  const opened = drill && open.at === drill.createdAt ? open.items : NONE

  const generate = async () => {
    setErr(null)
    setStarting(Date.now())
    try {
      const d = await api.drill.generate()
      if (d) setOpen({ at: d.createdAt, items: NONE })
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setStarting(null)
      reload()
    }
  }
  const toggle = (d: Drill, i: number, on: boolean) => {
    if (on === opened.has(i)) return
    const next = new Set(opened)
    if (on) next.add(i)
    else next.delete(i)
    setOpen({ at: d.createdAt, items: next })
  }
  const allOpen = !!drill && drill.items.every((_, i) => opened.has(i))
  const copy = async (d: Drill) => {
    await api.copy(drillMarkdown(d, snap.course.name))
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="page col" style={{ gap: 16 }}>
      <div className="row wrap">
        <h1>{t('Прогон перед защитой')}</h1>
        <span className="muted ws-current" title={snap.course.name}>
          · {snap.course.name}
        </span>
      </div>
      <p className="muted drill-intro">
        {t(
          'Вопросы, которые преподаватель скорее всего задаст по вашим файлам и заданию, — от базовых до каверзных, с короткими ответами вслух. Сначала попробуйте ответить сами, потом откройте ответ.'
        )}
      </p>

      <section className="card col">
        <div className="row wrap">
          <button
            className="btn primary drill-go"
            disabled={!!busy || live || view.empty}
            title={live ? t('Остановите сессию, чтобы запустить прогон.') : undefined}
            onClick={() => void generate()}
          >
            {t('🎯 Прогнать по вопросам преподавателя')}
          </button>
          <span className="chip" title={t(MODE_LABEL[defenseMode])}>
            {MODE_ICON[defenseMode]} {t(MODE_LABEL[defenseMode])}
          </span>
          <span className="chip" lang={answerLang}>
            {ENDONYM[answerLang]}
          </span>
          {busy && (
            <>
              <span className="small muted" role="status">
                {t('Готовлю вопросы… {s} с', { s: elapsed })}
              </span>
              <button className="btn sm ghost" onClick={() => void api.drill.cancel()}>
                {t('Отмена')}
              </button>
            </>
          )}
        </div>
        {view.empty && (
          <div className="row wrap banner small">
            <span className="grow">{t('Сначала добавьте код, отчёт или текст задания — вопросы строятся по ним.')}</span>
            <button className="btn sm" onClick={() => ctx.go('study')}>
              {t('Учебный контекст')}
            </button>
          </div>
        )}
        {live && <div className="banner small">{t('Остановите сессию, чтобы запустить прогон.')}</div>}
        {!drill && !busy && !view.empty && <div className="small faint">{t('Здесь появятся 5–7 вопросов с ответами.')}</div>}
        <ErrorText text={err} />
      </section>

      {drill && (
        <section className="card col" aria-labelledby="drill-title">
          <div className="row between wrap">
            <h2 id="drill-title">{t('Вопросы преподавателя')}</h2>
            <div className="row">
              <button className="btn sm ghost" onClick={() => setOpen({ at: drill.createdAt, items: allOpen ? NONE : new Set(drill.items.keys()) })}>
                {allOpen ? t('Свернуть все') : t('Раскрыть все')}
              </button>
              <button className="btn sm" onClick={() => void copy(drill)}>
                {copied ? t('Скопировано') : t('Копировать как Markdown')}
              </button>
            </div>
          </div>
          <div className="small faint">
            {fmtDate(drill.createdAt)} · {MODE_ICON[drill.mode]} {t(MODE_LABEL[drill.mode])} · {ENDONYM[drill.lang]} · {drill.model}
          </div>
          {view.stale && (
            <div className="banner warn small">
              {t('Файлы, задание, режим или язык изменились после этого прогона — запустите его снова, чтобы вопросы им соответствовали.')}
            </div>
          )}
          <ol className={`drill-list${ctx.settings.teleprompter ? ' teleprompter' : ''}`}>
            {drill.items.map((it, i) => (
              <li key={`${drill.createdAt}-${i}`} className={`drill-item ${it.level}`}>
                <details open={opened.has(i)} onToggle={(e) => toggle(drill, i, e.currentTarget.open)}>
                  <summary>
                    <span className="drill-n">{i + 1}</span>
                    <span className={`chip drill-level ${it.level}`}>{t(DRILL_LEVEL_LABEL[it.level])}</span>
                    <span className="drill-q" lang={drill.lang}>
                      {it.question}
                    </span>
                  </summary>
                  <div className="drill-answer" lang={drill.lang}>
                    <Markdown text={it.answer} />
                    {it.source && (
                      <span className="chip drill-source" title={t('Где это в материалах')}>
                        📄 {it.source}
                      </span>
                    )}
                  </div>
                </details>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  )
}
