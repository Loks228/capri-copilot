import { t, tk } from '@shared/i18n'
import type { StudioScreen } from '@shared/copilot'
import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import { ErrorText } from './ui'

const TABS: [StudioScreen, string][] = [
  ['chat', tk('Чат')],
  ['subjects', tk('Предметы')],
  ['bank', tk('Баланс')],
  ['profile', tk('Профиль')]
]

/**
 * «💬 Студія Capri»: the Capri Academy Mini App on the laptop screen. The page only keeps a frame; the Studio itself is
 * a separate view of the main process that sits exactly over it (the dashboard has no network of its own).
 */
export function StudioPage({ start }: { start?: StudioScreen }) {
  const frame = useRef<HTMLDivElement>(null)
  const [screen, setScreen] = useState<StudioScreen>(start ?? 'chat')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(true)

  useEffect(() => {
    const el = frame.current
    if (!el) return
    const rect = () => {
      const r = el.getBoundingClientRect()
      return { x: r.left, y: r.top, width: r.width, height: r.height }
    }
    let alive = true
    setBusy(true)
    setErr(null)
    void api.studio.show(screen, rect()).then(
      (r) => {
        if (!alive) return
        setBusy(false)
        if (r.status !== 'approved') setErr(r.message || t('Студия сейчас недоступна'))
      },
      (e: unknown) => {
        if (!alive) return
        setBusy(false)
        setErr((e as Error).message)
      }
    )
    const ro = new ResizeObserver(() => void api.studio.bounds(rect()))
    ro.observe(el)
    const onResize = () => void api.studio.bounds(rect())
    window.addEventListener('resize', onResize)
    return () => {
      alive = false
      ro.disconnect()
      window.removeEventListener('resize', onResize)
      void api.studio.hide()
    }
  }, [screen])

  return (
    <div className="col studio-page">
      <div className="row between wrap">
        <h1>{t('Студия Capri')}</h1>
        <div className="pills compact" role="tablist">
          {TABS.map(([id, label]) => (
            <button key={id} role="tab" aria-selected={screen === id} className={'pill' + (screen === id ? ' on' : '')} onClick={() => setScreen(id)}>
              {t(label)}
            </button>
          ))}
        </div>
      </div>
      <ErrorText text={err} />
      <div ref={frame} className="studio-frame" aria-busy={busy}>
        {busy && <span className="faint">{t('Открываю Студию…')}</span>}
      </div>
    </div>
  )
}
