import { useEffect, useRef, useState } from 'react'
import type { LicenseView } from '@shared/license'
import { deskOf, type DeskReply, type DeskState, type StudioScreen } from '@shared/copilot'
import type { Settings } from '@shared/types'
import { api, km, type InitialState } from '../lib/api'
import { CaptureController } from '../lib/audio'
import { useAsrFeed, useSettingsFeed, useSnapshot } from '../lib/hooks'
import { setLang, t } from '@shared/i18n'
import { CloudModal, KeyBanner, LocalNotice } from './CopilotDesk'
import { DefensePage } from './DefensePage'
import { DrillPage } from './DrillPage'
import { StudioPage } from './StudioPage'
import { History } from './History'
import { Home } from './Home'
import { Live } from './Live'
import { accountName, LoginGate, paidDate } from './LoginGate'
import { Onboarding } from './Onboarding'
import { StudyPage } from './StudyPage'
import { SettingsPage } from './settings/SettingsPage'

export type Page = 'studio' | 'defense' | 'home' | 'live' | 'history' | 'study' | 'drill' | 'settings'

export interface Ctx {
  init: InitialState
  settings: Settings
  /** The Capri Academy sign-in; the dashboard shows the login screen unless it is active. */
  license: LicenseView
  patch: (p: Parameters<typeof api.patchSettings>[0]) => Promise<void>
  go: (p: Page, sub?: string) => void
}

export function App() {
  const [init, setInit] = useState<InitialState | null>(null)
  const [page, setPage] = useState<Page>('home')
  const [sub, setSub] = useState<string | undefined>()
  const [license, setLicense] = useState<LicenseView | null>(null)
  /** The plan and the weekly pool as the server sees it now; null until the first answer (or offline, or local mode). */
  const [deskState, setDesk] = useState<DeskState | null>(null)
  /** local mode: the invitation to Capri Cloud after a click on a locked tab */
  const [cloudAsk, setCloudAsk] = useState(false)
  const [hasKey, setHasKey] = useState(true)
  const snap = useSnapshot(init?.snapshot ?? null)
  const [settings, setSettings] = useSettingsFeed(init?.settings ?? null)
  const asr = useAsrFeed(init?.asr ?? null)
  const capture = useRef(new CaptureController())
  const settingsRef = useRef<Settings | null>(null)
  useEffect(() => {
    settingsRef.current = settings
  }, [settings])

  useEffect(() => {
    void api.state().then((s) => {
      setInit(s)
      setSettings(s.settings)
      setLicense((cur) => cur ?? s.license)
    })
  }, [setSettings])

  useEffect(() => km.onLicense(setLicense), [])

  const active = license?.state === 'active'
  const local = settings?.appMode === 'local' && !active
  useEffect(() => {
    if (!active) return
    void api.copilot.status().then(
      (r) => setDesk(deskOf(r.copilot)),
      () => setDesk(null)
    )
  }, [active])
  // local mode: AI answers need the student's own provider (a key, or a local Ollama / LM Studio server)
  useEffect(() => {
    if (!local) return
    void api.providers.list().then(
      (list) => setHasKey(list.some((p) => p.hasKey || /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(p.baseUrl))),
      () => setHasKey(false)
    )
  }, [local, page])

  useEffect(() => {
    if (!settings) return
    document.documentElement.dataset.theme = settings.overlay.theme === 'light' ? 'light' : 'dark'
  }, [settings])

  useEffect(
    () =>
      km.onCapture((m) => {
        const st = settingsRef.current
        if (!st) return
        if (m.action === 'start') {
          void capture.current.start({
            sessionId: m.sessionId,
            micDeviceId: st.audio.micDeviceId,
            systemDeviceId: st.audio.systemDeviceId,
            captureMic: st.audio.captureMic && st.consent.mic,
            captureSystem: st.audio.captureSystem && st.consent.system,
            endOfSpeech: st.audio.endOfSpeech
          })
          setPage('live')
        } else if (m.action === 'stop') void capture.current.stop()
        else if (m.action === 'cut') void capture.current.cut(m.sources, m.when).then((cut) => km.sendAudioCut(m.id, cut))
        else if (m.action === 'pause') void capture.current.pause()
        else void capture.current.resume()
      }),
    []
  )

  if (!init || !settings || !snap || !license) return <div className="boot">Capri CoPilot…</div>

  const patch = async (p: Parameters<typeof api.patchSettings>[0]) => {
    setSettings(await api.patchSettings(p))
  }
  const go = (p: Page, s?: string) => {
    setPage(p)
    setSub(s)
  }
  const ctx: Ctx = { init, settings, license, patch, go }
  // every live answer carries the fresh pool; a 401/403 from the own key marks it dead at once
  const onReply = (r: DeskReply) => {
    const next = deskOf(r.copilot)
    if (r.status === 'key_invalid')
      setDesk((d) => {
        const base = next ?? d
        return base ? { ...base, access: { ...base.access, azure: 'invalid', reason: 'key_invalid', message: r.message || base.access.message } } : base
      })
    else if (next) setDesk(next)
  }
  const toProfile = () => go('studio', 'profile')
  const desk = license.state === 'active' ? deskState : null
  setLang(settings.uiLang)
  const toCloud = () => {
    setCloudAsk(false)
    void api.license.login(null).catch(() => {})
  }

  // A session already running is never covered: an envelope that runs out mid-defense only stops new answers.
  if (license.state !== 'active' && !local && !snap.sessionId) return <LoginGate ctx={ctx} view={license} />
  if (!settings.onboarded) return <Onboarding ctx={ctx} asr={asr} />

  // Capri Cloud tabs: in local mode they stay in place with a lock and open the Telegram invitation
  const CLOUD: Page[] = ['studio', 'defense']
  const openPage = (p: Page) => (local && CLOUD.includes(p) ? setCloudAsk(true) : go(p))
  const nav: [Page, string][] = [
    ['defense', t('Защита работы (CoPilot)')],
    ['home', t('Главная')],
    ['live', t('Сессия')],
    ['study', t('Учебный контекст')],
    ['drill', t('Прогон перед защитой')],
    ['history', t('История')],
    ['settings', t('Настройки')]
  ]

  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">
          <span className="brand-mark">
            C<i />
          </span>
          <span>Capri CoPilot</span>
        </div>
        <div className="mode-switch" role="tablist" aria-label={t('Режим')}>
          <button role="tab" aria-selected={page !== 'studio'} className={page !== 'studio' ? 'on' : ''} onClick={() => go(page === 'studio' ? 'home' : page)}>
            {t('🛡 Суфлёр и Защита (CoPilot)')}
          </button>
          <button role="tab" aria-selected={page === 'studio'} className={page === 'studio' ? 'on' : ''} onClick={() => openPage('studio')}>
            {(local ? '🔒 ' : '') + t('💬 Студия Capri')}
          </button>
        </div>
        <nav>
          {nav.map(([p, label]) => (
            <button key={p} className={page === p ? 'on' : ''} onClick={() => openPage(p)}>
              {(local && CLOUD.includes(p) ? '🔒 ' : '') + t(label)}
              {p === 'live' && snap.sessionId && <span className={`dot ${snap.listening ? 'ok' : 'warn'}`} />}
            </button>
          ))}
        </nav>
        <div className="grow" />
        <div className="side-foot">
          {snap.sessionId && (
            <button className="btn danger sm" onClick={() => void api.session.panic()} title={settings.shortcuts.panic}>
              {t('Аварийная остановка')}
            </button>
          )}
          {license.state === 'active' ? (
            <button className="btn ghost sm account-chip" onClick={() => go('settings', 'account')} title={t('Аккаунт Capri Academy')}>
              <span className="account-name">{accountName(license.account)}</span>
              <span className="faint">
                {license.account.tier === 'free'
                  ? t('Free · тест-драйв 5 подсказок в неделю')
                  : license.account.tier === 'start'
                    ? t('Start активен до {date}', { date: paidDate(license.account) })
                    : t('Pro активна до {date}', { date: paidDate(license.account) })}
              </span>
            </button>
          ) : local ? (
            <button className="btn primary sm" onClick={() => setCloudAsk(true)} title={t('☁️ Войти через Telegram (Capri Cloud)')}>
              {'☁️ ' + t('Capri Cloud')}
            </button>
          ) : (
            <button className="btn danger sm" onClick={() => go('settings', 'account')}>
              {t('Нужно обновить подписку')}
            </button>
          )}
          <div className="faint small">
            v{init.version} · {local ? t('локально') : settings.offline ? t('офлайн') : 'Capri Cloud'}
          </div>
        </div>
      </aside>
      <main className={'main' + (page === 'studio' ? ' studio-main' : ' scroll')}>
        {desk?.access.reason === 'key_invalid' && page !== 'studio' && <KeyBanner text={desk.access.message} onFix={toProfile} />}
        {local && page !== 'settings' && <LocalNotice hasKey={hasKey} onKeys={() => go('settings', 'providers')} onCloud={() => setCloudAsk(true)} />}
        {page === 'studio' && !local && <StudioPage key={sub ?? 'chat'} start={sub as StudioScreen | undefined} />}
        {page === 'defense' && !local && desk && <DefensePage desk={desk} snap={snap} onReply={onReply} openStudio={toProfile} />}
        {page === 'defense' && !local && !desk && <p className="muted">{t('Нет связи с Capri Academy — проверьте интернет')}</p>}
        {page === 'home' && <Home ctx={ctx} snap={snap} />}
        {page === 'live' && <Live ctx={ctx} snap={snap} />}
        {page === 'history' && <History />}
        {page === 'study' && <StudyPage ctx={ctx} snap={snap} />}
        {page === 'drill' && <DrillPage ctx={ctx} snap={snap} />}
        {page === 'settings' && <SettingsPage ctx={ctx} snap={snap} asr={asr} tab={sub} />}
      </main>
      {cloudAsk && <CloudModal onSignIn={toCloud} onClose={() => setCloudAsk(false)} />}
    </div>
  )
}
