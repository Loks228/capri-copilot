import { t, tk } from '@shared/i18n'
import type { AcademyItem, AcademyKind } from '@shared/license'
import { useState } from 'react'
import { api } from '../lib/api'
import { useAsync } from '../lib/hooks'
import { ErrorText, fmtDate, fmtTokens } from './ui'

const KINDS: [AcademyKind, string][] = [
  ['lecture', tk('Лекции')],
  ['skill', tk('Скилы')],
  ['cheatsheet', tk('Шпаргалки')],
  ['test', tk('Тесты')]
]

/**
 * «Sync from Capri Academy»: the lectures, skills, cheat sheets and tests of the student's bot library, copied into the
 * local database. A file becomes a material of the open workspace only when the student adds it.
 */
export function AcademyCard({ courseId, docNames, onAdded }: { courseId: string; docNames: ReadonlySet<string>; onAdded: () => void }) {
  const [lib, reload] = useAsync(() => api.academy.list(), [])
  const [busy, setBusy] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)

  const run = async (key: string, fn: () => Promise<string | null>) => {
    setErr(null)
    setNote(null)
    setBusy(key)
    try {
      setNote(await fn())
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(null)
    }
  }
  const sync = () =>
    run('sync', async () => {
      const r = await api.academy.sync()
      reload()
      return t('Синхронизировано: лекции — {l}, скилы — {s}, шпаргалки и тесты — {w}', { l: r.lectures, s: r.skills, w: r.works })
    })
  const add = (item: AcademyItem) =>
    run(item.id, async () => {
      const r = await api.academy.add(courseId, item.id)
      onAdded()
      return t('«{name}» добавлен в материалы', { name: r.name })
    })

  return (
    <section className="card col academy">
      <div className="row between wrap">
        <h2>{t('Синхронизация с Capri Academy')}</h2>
        <button className="btn primary sm" disabled={busy !== null} onClick={() => void sync()}>
          {busy === 'sync' ? t('Синхронизирую…') : t('Синхронизировать')}
        </button>
      </div>
      <p className="small muted academy-lead">
        {t('Лекции, скилы, шпаргалки и тесты из бота Capri Academy. Добавьте нужные файлы в это пространство — они станут материалами для ответов.')}
      </p>
      {lib?.syncedAt ? <div className="small faint">{t('Последняя синхронизация: {date}', { date: fmtDate(lib.syncedAt) })}</div> : null}
      {note && <div className="banner ok small">{note}</div>}
      <ErrorText text={err} />
      {lib && !lib.items.length && <div className="small faint">{t('Библиотека ещё не синхронизирована.')}</div>}
      {KINDS.map(([kind, label]) => {
        const items = lib?.items.filter((i) => i.kind === kind) ?? []
        if (!items.length) return null
        return (
          <details key={kind} className="academy-group" open={kind === 'lecture'}>
            <summary>
              {t(label)} · {items.length}
            </summary>
            {items.map((item) => {
              const added = docNames.has(item.title)
              return (
                <div key={item.id} className="row small doc-row">
                  {item.folder && (
                    <span className="chip" title={item.folder}>
                      {item.folder}
                    </span>
                  )}
                  <span className="grow doc-name" title={item.title}>
                    {item.title}
                  </span>
                  <span className="faint">~{fmtTokens(Math.ceil(item.chars / 4))}</span>
                  {added && <span className="chip accent">{t('в материалах')}</span>}
                  <button
                    className="btn sm"
                    disabled={busy !== null}
                    onClick={() => void add(item)}
                    aria-label={t('Добавить «{name}» в пространство', { name: item.title })}
                  >
                    {added ? t('Обновить') : t('Добавить')}
                  </button>
                </div>
              )
            })}
          </details>
        )
      })}
    </section>
  )
}
