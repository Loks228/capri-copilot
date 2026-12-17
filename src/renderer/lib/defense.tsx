import { useEffect, useState } from 'react'
import { t } from '@shared/i18n'
import { ENDONYM, ENDONYM_SHORT } from '@shared/endonyms'
import { ANSWER_LANGS, DEFENSE_MODES, MODE_HINT, MODE_ICON, MODE_KEY, MODE_LABEL, modeForKey, REFINE_ACTIONS, REFINE_LABEL } from '@shared/modes'
import type { AnswerEvent, DefenseMode, Lang, RefineSource } from '@shared/types'
import { api } from './api'

// Shared by the dashboard and the overlay: the defense mode, the answer language, the quick follow-ups and images.

/** Typing a «1» into a field must stay a «1». */
function typing(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  return !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))
}

/** Keys 1 / 2 / 3 switch the defense mode while this window has the focus and no field is being typed in. */
export function useModeKeys(current: DefenseMode): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.repeat || typing(e.target)) return
      const mode = modeForKey(e.key)
      if (!mode) return
      e.preventDefault()
      if (mode !== current) void api.session.setMode(mode)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [current])
}

const MAX_SOURCE_BYTES = 25 * 1024 * 1024
const MAX_SIDE = 2000

/** Any image the browser can decode becomes PNG bytes, at most 2000 px on its long side, before it leaves the page. */
export async function imageToPng(blob: Blob): Promise<Uint8Array> {
  if (!blob.type.startsWith('image/') || blob.size > MAX_SOURCE_BYTES) throw new Error(t('Нужен файл изображения до 25 МБ'))
  const bmp = await createImageBitmap(blob)
  try {
    const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height))
    const canvas = new OffscreenCanvas(Math.max(1, Math.round(bmp.width * k)), Math.max(1, Math.round(bmp.height * k)))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error(t('Не удалось прочитать изображение'))
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    const png = await canvas.convertToBlob({ type: 'image/png' })
    return new Uint8Array(await png.arrayBuffer())
  } finally {
    bmp.close()
  }
}

/** Sends an image to be answered in the active mode; returns the error text, if any, for the caller to show. */
export async function sendImage(blob: Blob): Promise<string | null> {
  try {
    await api.session.image(await imageToPng(blob))
    return null
  } catch (e) {
    return e instanceof Error ? e.message : String(e)
  }
}

/** Ctrl+V of an image anywhere in the window answers it; pasted text keeps its usual behaviour. */
export function usePasteImage(onError: (text: string) => void): void {
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const item = [...(e.clipboardData?.items ?? [])].find((i) => i.kind === 'file' && i.type.startsWith('image/'))
      const file = item?.getAsFile()
      if (!file) return
      e.preventDefault()
      void sendImage(file).then((err) => err && onError(err))
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [onError])
}

export function ModeSwitch({ value, compact }: { value: DefenseMode; compact?: boolean }) {
  return (
    <div className={`seg ${compact ? 'compact' : ''}`} role="group" aria-label={t('Режим защиты')}>
      {DEFENSE_MODES.map((m) => {
        const label = t(MODE_LABEL[m])
        return (
          <button
            key={m}
            className={value === m ? 'on' : ''}
            aria-pressed={value === m}
            title={`${label} — ${t(MODE_HINT[m])} (${MODE_KEY[m]})`}
            onClick={() => void api.session.setMode(m)}
          >
            {MODE_ICON[m]}
            {!compact && <span> {label}</span>}
            {!compact && <kbd>{MODE_KEY[m]}</kbd>}
          </button>
        )
      })}
    </div>
  )
}

export function AnswerLangSwitch({ value, compact }: { value: Lang; compact?: boolean }) {
  return (
    <div className={`seg ${compact ? 'compact' : ''}`} role="group" aria-label={t('Язык ответа')}>
      {ANSWER_LANGS.map((l) => (
        <button
          key={l}
          lang={l}
          className={value === l ? 'on' : ''}
          aria-pressed={value === l}
          title={t('Язык ответа: {lang}', { lang: ENDONYM[l] })}
          onClick={() => void api.patchSettings({ answerLang: l })}
        >
          {compact ? ENDONYM_SHORT[l] : ENDONYM[l]}
        </button>
      ))}
    </div>
  )
}

/** «🗣 Live speech / teleprompter»: the next answers come as speech to read aloud, and every answer shows in large type. */
export function TeleprompterToggle({ on }: { on: boolean }) {
  return (
    <button
      className={`btn sm tp-toggle${on ? ' on' : ''}`}
      aria-pressed={on}
      title={t('Ответы пишутся живой речью для чтения вслух: короткие абзацы, ключевые термины жирным, крупный контрастный шрифт.')}
      onClick={() => void api.patchSettings({ teleprompter: !on })}
    >
      {t('🗣 Живая речь / Суфлёр')}
    </button>
  )
}

/**
 * The quick follow-ups under an answer. They wait until the answer is written; the one being written is marked, and
 * pressing another replaces it.
 */
export function RefinePills({ of, answer, active, compact }: { of: RefineSource; answer?: AnswerEvent; active?: AnswerEvent; compact?: boolean }) {
  const ready = !!answer?.text.trim() && answer.status !== 'streaming'
  const busy = active?.status === 'streaming' ? active.refine?.action : undefined
  return (
    <div className={`pills ${compact ? 'compact' : ''}`} role="group" aria-label={t('Уточнить ответ')}>
      {REFINE_ACTIONS.map((a) => {
        const label = t(REFINE_LABEL[a])
        return (
          <button key={a} className={`pill ${busy === a ? 'on' : ''}`} disabled={!ready} title={label} aria-label={label} onClick={() => void api.session.refine(a, of)}>
            {compact ? [...label][0] : label}
          </button>
        )
      })}
    </div>
  )
}

/** A short-lived «Copied» on the button that copied. */
export function useFlag(ms = 1500): [boolean, () => void] {
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (!on) return
    const id = setTimeout(() => setOn(false), ms)
    return () => clearTimeout(id)
  }, [on, ms])
  return [on, () => setOn(true)]
}
