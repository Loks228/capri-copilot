import { t, tk } from '@shared/i18n'
import type { Account, LicenseView, PushResult, SignOutReason } from '@shared/license'
import { useEffect, useState, type FormEvent } from 'react'
import { BOT_URL } from '@shared/copilot'
import { api } from '../lib/api'
import type { Ctx } from './App'
import { ErrorText, UiLangSelect } from './ui'

export const accountName = (a: Account): string => (a.username ? `@${a.username}` : t('ID {id}', { id: a.chatId }))

/** The last day of the paid Pro period, as the server gives it (UTC), in the YYYY-MM-DD form. */
export const paidDate = (a: Account): string => a.paidUntil.slice(0, 10)

const SIGNED_OUT: Record<SignOutReason, string> = {
  denied: tk('Вход отклонён в Telegram.'),
  not_pro: tk('Тариф в боте закончился. Оформите Start или Pro в боте (Баланс) и войдите снова — или продолжайте на бесплатном тест-драйве.'),
  expired: tk('Время запроса истекло — начните вход ещё раз.'),
  revoked: tk('Сессия завершена — войдите снова.'),
  tampered: tk('Ответ сервера не прошёл проверку подписи — вход не выполнен.'),
  signed_out: tk('Вы вышли из аккаунта.')
}

/** Free has no CoPilot: the tariffs are bought in the bot (Telegram Stars), so the button opens it. */
function PaywallButton() {
  return (
    <div className="row wrap">
      <button className="btn primary" onClick={() => void api.open(BOT_URL)}>
        {t('Открыть тарифы в боте')}
      </button>
    </div>
  )
}

const PUSH_TEXT: Record<'link' | PushResult, string> = {
  link: tk('Telegram открыт: запустите бота (кнопка «Start»), затем нажмите «✅ Підтвердити вхід».'),
  none: tk('Telegram открыт: запустите бота (кнопка «Start»), затем нажмите «✅ Підтвердити вхід».'),
  sent: tk('Запрос отправлен в Telegram: откройте бота и нажмите «✅ Підтвердити вхід».'),
  not_found: tk('Этот аккаунт не найден в боте. Откройте бота кнопкой ниже — запрос придёт туда.'),
  failed: tk('Telegram не доставил запрос. Откройте бота кнопкой ниже.')
}

/** Shown on the login screen and in Settings: what leaves this computer and what does not. */
export function PrivacyNote() {
  return (
    <p className="small muted privacy-note">
      {t(
        '🔒 Конфиденциальность. Capri Cloud: текст вашей работы хранится на сервере Capri 90 минут (или до «Завершить защиту»), каждый ответ отправляет только вопрос; ответ пишет ваш ключ Azure или модель Capri. Локальный режим: распознавание речи и все данные остаются на этом компьютере, ответы идут напрямую к вашему провайдеру ИИ, серверы Capri не используются. Не передавайте доступ к своему Telegram или к сессии CoPilot другим людям.'
      )}
    </p>
  )
}

function useSecondsLeft(until: number | null): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (until === null) return
    // The clock is read again at once: the screen may have been open for a while before the request started.
    const tick = () => setNow(Date.now())
    const first = setTimeout(tick, 0)
    const id = setInterval(tick, 1000)
    return () => {
      clearTimeout(first)
      clearInterval(id)
    }
  }, [until])
  return until === null ? 0 : Math.max(0, Math.ceil((until - now) / 1000))
}

/**
 * Capri CoPilot answers with prompt templates that come only inside the signed session envelope, so without a valid
 * sign-in this screen replaces the dashboard. The student signs in by approving a request in the Telegram bot.
 */
export function LoginGate({ ctx, view }: { ctx: Ctx; view: LicenseView }) {
  const [who, setWho] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const left = useSecondsLeft(view.state === 'pending' ? view.expiresAt : null)

  const act = async (fn: () => Promise<unknown>) => {
    setErr(null)
    setBusy(true)
    try {
      await fn()
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const send = (e: FormEvent) => {
    e.preventDefault()
    if (who.trim()) void act(() => api.license.login(who.trim()))
  }

  return (
    <div className="onb">
      <div className="onb-card card gate">
        <div className="row between wrap">
          <div className="brand">
            <span className="brand-mark">
              C<i />
            </span>
            <span>Capri CoPilot</span>
          </div>
          <label className="row small">
            <span className="muted" style={{ whiteSpace: 'nowrap' }}>
              {t('Язык интерфейса')}
            </span>
            <UiLangSelect value={ctx.settings.uiLang} onChange={(l) => void ctx.patch({ uiLang: l })} />
          </label>
        </div>
        <h1>{t('Вход через Telegram')}</h1>

        {view.state === 'pending' ? (
          <>
            <div className="banner ok col" aria-live="polite">
              <b>{t('Подтвердите вход в Telegram-боте...')}</b>
              <span className="small">{t(PUSH_TEXT[view.via === 'link' ? 'link' : view.push])}</span>
            </div>
            {view.checkCode && (
              <div className="gate-code">
                {t('Код на экране компьютера')}: <span className="mono">{view.checkCode}</span>
                <div className="small faint">{t('Подтверждайте вход, только если в боте тот же код.')}</div>
              </div>
            )}
            <div className="small faint">{t('Запрос действует ещё {s} с', { s: left })}</div>
            <div className="row wrap">
              <button className="btn" disabled={busy} onClick={() => void act(() => api.license.openLink())}>
                {t('Открыть Telegram')}
              </button>
              <button className="btn ghost" disabled={busy} onClick={() => void act(() => api.license.cancel())}>
                {t('Отмена')}
              </button>
            </div>
          </>
        ) : view.state === 'expired' ? (
          <>
            <div className="banner warn">
              {view.why === 'not_pro' ? t(SIGNED_OUT.not_pro) : t('Подтверждение подписки устарело — обновите его (нужен интернет).')}
            </div>
            <div className="row wrap">
              <span className="chip">{accountName(view.account)}</span>
            </div>
            {view.why === 'not_pro' && <PaywallButton />}
            <div className="row wrap">
              <button className="btn primary" disabled={busy} onClick={() => void act(() => api.license.refresh())}>
                {t('Обновить подписку')}
              </button>
              <button className="btn ghost" disabled={busy} onClick={() => void act(() => api.license.logout())}>
                {t('Выйти из аккаунта')}
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="muted gate-lead">
              {t(
                'Выберите, как работать: Capri Cloud (вход через Telegram, бесплатный тест-драйв 5 подсказок в неделю, тарифы Start и Pro) или локально со своим ключом ИИ — без сервера и без входа.'
              )}
            </p>
            {view.state === 'signed_out' && view.reason && (
              <div className={`banner small ${view.reason === 'signed_out' ? '' : 'warn'}`}>{t(SIGNED_OUT[view.reason])}</div>
            )}
            {view.state === 'signed_out' && view.reason === 'not_pro' && <PaywallButton />}
            <div className="col entry-choice">
              <button className="btn primary big" disabled={busy} onClick={() => void act(() => api.license.login(null))}>
                {t('☁️ Войти через Telegram (Capri Cloud)')}
              </button>
              <button className="btn big" disabled={busy} onClick={() => void act(() => ctx.patch({ appMode: 'local' }))}>
                {t('💻 Запустить локально (Offline / BYOK)')}
              </button>
              <span className="small faint">
                {t(
                  'Локально: Whisper распознаёт речь на этом компьютере сразу, для ответов ИИ нужен ваш собственный API-ключ. Облачные вкладки будут закрыты замком.'
                )}
              </span>
            </div>
            <form className="col gate-push" onSubmit={send}>
              <span className="small muted">{t('Или отправьте запрос на свой аккаунт:')}</span>
              <div className="row wrap">
                <input
                  className="input grow"
                  value={who}
                  maxLength={64}
                  onChange={(e) => setWho(e.target.value)}
                  placeholder={t('@username или номер телефона')}
                  aria-label={t('Telegram: @username, номер телефона или ID')}
                />
                <button className="btn" type="submit" disabled={busy || !who.trim()}>
                  {t('Отправить запрос в Telegram')}
                </button>
              </div>
              <span className="small faint">{t('Номер телефона работает, когда вы поделились им с ботом (команда /copilot).')}</span>
            </form>
          </>
        )}
        <ErrorText text={err} />
        <PrivacyNote />
      </div>
    </div>
  )
}
