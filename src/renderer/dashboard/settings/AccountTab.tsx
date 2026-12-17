import { t } from '@shared/i18n'
import { useState } from 'react'
import { api } from '../../lib/api'
import type { Ctx } from '../App'
import { accountName, paidDate, PrivacyNote } from '../LoginGate'
import { ErrorText, Section } from '../ui'

/** The Capri Academy account: who is signed in, until when Pro is paid, a manual refresh and signing out. */
export function AccountTab({ ctx }: { ctx: Ctx }) {
  const view = ctx.license
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [confirm, setConfirm] = useState(false)

  const act = async (fn: () => Promise<unknown>, ok = false) => {
    setErr(null)
    setDone(false)
    setBusy(true)
    try {
      await fn()
      setDone(ok)
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const account = view.state === 'active' || view.state === 'expired' ? view.account : null
  return (
    <>
      <Section title={t('Аккаунт Capri Academy')}>
        {account ? (
          <>
            <div className="grid2">
              <div className="col">
                <span className="small muted">Telegram</span>
                <b className="account-name">{accountName(account)}</b>
                {account.username && <span className="small faint">{t('ID {id}', { id: account.chatId })}</span>}
              </div>
              <div className="col">
                <span className="small muted">{t('Подписка')}</span>
                <b>{view.state === 'active' ? t('Pro активна до {date}', { date: paidDate(account) }) : t('Нужно обновить подписку')}</b>
                {view.state === 'active' && (
                  <span className="small faint">
                    {t('Подтверждение действует до {date}; приложение обновляет его само.', { date: view.validUntil.slice(0, 10) })}
                  </span>
                )}
              </div>
            </div>
            <div className="row wrap">
              <button className="btn" disabled={busy} onClick={() => void act(() => api.license.refresh(), true)}>
                {t('Обновить подписку')}
              </button>
              {confirm ? (
                <>
                  <span className="small">{t('Выйти? Библиотека Capri Academy будет удалена с этого компьютера.')}</span>
                  <button className="btn danger sm" disabled={busy} onClick={() => void act(() => api.license.logout())}>
                    {t('Выйти из аккаунта')}
                  </button>
                  <button className="btn ghost sm" onClick={() => setConfirm(false)}>
                    {t('Отмена')}
                  </button>
                </>
              ) : (
                <button className="btn ghost danger" onClick={() => setConfirm(true)}>
                  {t('Выйти из аккаунта')}
                </button>
              )}
              {done && <span className="small muted">{t('Подписка обновлена')}</span>}
            </div>
          </>
        ) : (
          <p className="muted">{t('Вы не вошли в аккаунт.')}</p>
        )}
        <ErrorText text={err} />
      </Section>
      <Section title={t('Конфиденциальность')}>
        <PrivacyNote />
      </Section>
    </>
  )
}
