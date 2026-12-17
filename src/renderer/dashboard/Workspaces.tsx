import { ENDONYM, ENDONYM_SHORT } from '@shared/endonyms'
import { t } from '@shared/i18n'
import { MODE_ICON, MODE_LABEL } from '@shared/modes'
import type { AppSnapshot, Workspace } from '@shared/types'
import { useState, type CSSProperties, type FormEvent } from 'react'
import { api } from '../lib/api'
import { useAsync } from '../lib/hooks'
import type { Ctx } from './App'
import { ErrorText } from './ui'

// Saved subject workspaces («ООП Лаба 4», «Вишмат Модуль», «БД Курсач»). Each keeps its own files, assignment, notes,
// defense mode and answer language; the main process checks every name and refuses to switch during a session.

/** The main process cuts names at 80 characters too; the field stops there so nothing is cut silently. */
const MAX_NAME = 80

/** The workspace list, fresh after anything that changes a row: a switch, a mode or language change, new files. */
export function useWorkspaces(ctx: Ctx, snap: AppSnapshot): [Workspace[] | null, () => void] {
  const { activeProfileId, defenseMode, answerLang } = ctx.settings
  const [list, reload] = useAsync(() => api.profiles.list(), [activeProfileId, defenseMode, answerLang, snap.context.files, snap.course.name])
  return [list, reload]
}

/** A compact switcher for the Home page and the defense bar of the Live view. */
export function WorkspaceSwitcher({ ctx, snap, style }: { ctx: Ctx; snap: AppSnapshot; style?: CSSProperties }) {
  const [list] = useWorkspaces(ctx, snap)
  const [err, setErr] = useState<string | null>(null)
  const live = !!snap.sessionId
  return (
    <>
      <select
        className="input ws-switch"
        style={style}
        value={ctx.settings.activeProfileId}
        disabled={live || !list}
        title={live ? t('Во время сессии профиль не переключается: сначала остановите её.') : t('Профиль предмета')}
        aria-label={t('Профиль предмета')}
        onChange={(e) => {
          setErr(null)
          api.profiles.activate(e.target.value).catch((x: Error) => setErr(x.message))
        }}
      >
        {(list ?? []).map((w) => (
          <option key={w.id} value={w.id}>
            {w.name}
          </option>
        ))}
      </select>
      <ErrorText text={err} />
    </>
  )
}

/** The Study context page: open, create, rename and delete workspaces. */
export function WorkspacesCard({ ctx, snap, workspaces, reload }: { ctx: Ctx; snap: AppSnapshot; workspaces: Workspace[]; reload: () => void }) {
  const [err, setErr] = useState<string | null>(null)
  const [creating, setCreating] = useState<string | null>(null)
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const live = !!snap.sessionId

  const run = async (op: () => Promise<unknown>): Promise<boolean> => {
    setErr(null)
    try {
      await op()
      return true
    } catch (e) {
      setErr((e as Error).message)
      return false
    } finally {
      reload()
    }
  }
  const create = async (e: FormEvent) => {
    e.preventDefault()
    if (creating !== null && (await run(() => api.profiles.create(creating)))) setCreating(null)
  }
  const rename = async (e: FormEvent) => {
    e.preventDefault()
    if (renaming && (await run(() => api.profiles.rename(renaming.id, renaming.name)))) setRenaming(null)
  }

  return (
    <section className="card col" aria-labelledby="ws-title">
      <div className="row between wrap">
        <h2 id="ws-title">{t('Профили предметов')}</h2>
        {creating === null && (
          <button className="btn sm primary" onClick={() => setCreating('')}>
            {t('+ Новый профиль')}
          </button>
        )}
      </div>
      <div className="small muted">{t('Каждый профиль хранит свои файлы, задание, заметки, режим защиты и язык ответа.')}</div>
      {live && <div className="banner small">{t('Во время сессии профиль не переключается: сначала остановите её.')}</div>}
      {creating !== null && (
        <form className="row" onSubmit={(e) => void create(e)}>
          <input
            className="input grow"
            autoFocus
            maxLength={MAX_NAME}
            value={creating}
            onChange={(e) => setCreating(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setCreating(null)}
            placeholder={t('Например, «ООП — лабораторная 4»')}
            aria-label={t('Название нового профиля')}
          />
          <button className="btn sm primary" type="submit" disabled={!creating.trim()}>
            {t('Создать')}
          </button>
          <button className="btn sm ghost" type="button" onClick={() => setCreating(null)}>
            {t('Отмена')}
          </button>
        </form>
      )}
      <ul className="ws-list" aria-label={t('Профили предметов')}>
        {workspaces.map((w) => {
          const active = w.id === ctx.settings.activeProfileId
          return (
            <li key={w.id} className={`ws-row col ${active ? 'on' : ''}`} aria-current={active ? 'true' : undefined}>
              {renaming?.id === w.id ? (
                <form className="row" onSubmit={(e) => void rename(e)}>
                  <input
                    className="input grow"
                    autoFocus
                    maxLength={MAX_NAME}
                    value={renaming.name}
                    onChange={(e) => setRenaming({ id: w.id, name: e.target.value })}
                    onKeyDown={(e) => e.key === 'Escape' && setRenaming(null)}
                    aria-label={t('Новое название для «{name}»', { name: w.name })}
                  />
                  <button className="btn sm primary" type="submit" disabled={!renaming.name.trim()}>
                    {t('Сохранить')}
                  </button>
                  <button className="btn sm ghost" type="button" onClick={() => setRenaming(null)}>
                    {t('Отмена')}
                  </button>
                </form>
              ) : (
                <div className="row wrap">
                  <span className="ws-name grow" title={w.name}>
                    {w.name}
                  </span>
                  <span className="chip" title={t(MODE_LABEL[w.defenseMode])}>
                    {MODE_ICON[w.defenseMode]} {t(MODE_LABEL[w.defenseMode])}
                  </span>
                  <span className="chip" lang={w.answerLang} title={t('Язык ответа: {lang}', { lang: ENDONYM[w.answerLang] })}>
                    {ENDONYM_SHORT[w.answerLang]}
                  </span>
                  <span className="small faint">{t('файлов: {n}', { n: w.files })}</span>
                  {active ? (
                    <span className="small ws-active">{t('Открыт сейчас')}</span>
                  ) : (
                    <button
                      className="btn sm"
                      disabled={live}
                      onClick={() => void run(() => api.profiles.activate(w.id))}
                      aria-label={t('Открыть «{name}»', { name: w.name })}
                    >
                      {t('Открыть')}
                    </button>
                  )}
                  <button
                    className="btn ghost sm"
                    onClick={() => {
                      setDeleting(null)
                      setRenaming({ id: w.id, name: w.name })
                    }}
                    title={t('Переименовать')}
                    aria-label={t('Переименовать «{name}»', { name: w.name })}
                  >
                    ✎
                  </button>
                  <button
                    className="btn ghost sm danger"
                    disabled={workspaces.length < 2 || (active && live)}
                    onClick={() => {
                      setRenaming(null)
                      setDeleting(w.id)
                    }}
                    title={workspaces.length < 2 ? t('Нельзя удалить последний профиль предмета') : t('Удалить профиль «{name}»', { name: w.name })}
                    aria-label={t('Удалить профиль «{name}»', { name: w.name })}
                  >
                    ✕
                  </button>
                </div>
              )}
              {deleting === w.id && (
                <div className="row wrap banner warn small">
                  <span className="grow">
                    {t('Удалить «{name}» вместе с файлами ({n}), заданием и заметками? Это нельзя отменить.', { name: w.name, n: w.files })}
                  </span>
                  <button
                    className="btn danger sm"
                    onClick={async () => {
                      if (await run(() => api.profiles.remove(w.id))) setDeleting(null)
                    }}
                  >
                    {t('Да, удалить')}
                  </button>
                  <button className="btn ghost sm" onClick={() => setDeleting(null)}>
                    {t('Отмена')}
                  </button>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      <ErrorText text={err} />
    </section>
  )
}
