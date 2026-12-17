import { t, tk } from '@shared/i18n'
import { BOT_URL, TIER_COMPARE, type DeskPool, type DeskState } from '@shared/copilot'
import { api } from '../lib/api'

/** The persistent banner of a dead own key (Azure or NVIDIA answered 401/403): one click opens Профіль in the Studio. */
export function KeyBanner({ text, onFix }: { text: string; onFix: () => void }) {
  return (
    <div className="card desk-banner" role="alert">
      <span>{text}</span>
      <button className="btn primary sm" onClick={onFix}>
        {t('Открыть Профиль')}
      </button>
    </div>
  )
}

/** «Доступно для суфлера: 85 запитів (55 спільний банк + 30 резерв CoPilot)», in the UI language. */
export function poolText(p: DeskPool): string {
  if (p.shared.limit === 0 && p.chat_reserve.limit === 0)
    return t('Тест-драйв суфлёра: {n} из {m} подсказок на этой неделе', { n: p.copilot_left, m: p.copilot_reserve.limit })
  const base = t('Доступно для суфлёра: {n} запросов ({shared} общий банк + {reserve} резерв CoPilot)', {
    n: p.copilot_left,
    shared: p.shared.left,
    reserve: p.copilot_reserve.left
  })
  return p.bonus_left > 0 ? base + ' ' + t('+ {n} бонусных', { n: p.bonus_left }) : base
}

/** Header counter of the weekly pool (replaces the 2026-12-15 test-drive counter). */
export function PoolCounter({ desk }: { desk: DeskState }) {
  if (!desk.pool || desk.unlimited) return null
  const low = desk.pool.copilot_left <= 3
  return (
    <span className={'pill desk-pool' + (low ? ' warn' : ' on')} aria-label={t('Запросы суфлёра')}>
      🛡 {poolText(desk.pool)}
      {desk.pool.mult > 1 ? ' · 🔑 ×' + String(desk.pool.mult).replace('.', ',') : ''}
    </span>
  )
}

const ROW_LABELS = [tk('Пошаговые решения в неделю'), tk('Быстрые ответы в неделю'), tk('Новые файлы в неделю'), tk('Файлов в предмете')]

/** Why Pro wins on every line, and the "+250 stars" upgrade (paid in Telegram). */
export function UpgradeCard({ text, onClose }: { text?: string; onClose?: () => void }) {
  return (
    <section className="card col desk-upgrade" aria-label={t('Переход на Pro')}>
      <div className="row between wrap">
        <h2>{t('Переход на Pro')}</h2>
        {onClose && (
          <button className="btn ghost sm" onClick={onClose}>
            {t('Закрыть')}
          </button>
        )}
      </div>
      {text && <p>{text}</p>}
      <table className="desk-compare">
        <thead>
          <tr>
            <th />
            <th>{t('Start + ключи')}</th>
            <th>Pro</th>
            <th>{t('Pro + ключи')}</th>
          </tr>
        </thead>
        <tbody>
          {TIER_COMPARE.map((r, i) => (
            <tr key={r.key}>
              <th scope="row">{t(ROW_LABELS[i])}</th>
              <td>{r.start}</td>
              <td>
                <b>{r.pro}</b>
              </td>
              <td>
                <b>{r.proKeys}</b>
              </td>
            </tr>
          ))}
          <tr>
            <th scope="row">{t('Суфлёр CoPilot в неделю')}</th>
            <td>65</td>
            <td>
              <b>150</b>
            </td>
            <td>
              <b>225</b>
            </td>
          </tr>
        </tbody>
      </table>
      <p className="small muted">
        {t('Даже Start с обоими ключами меньше, чем Pro без ключей. Доплата разницы +250 ⭐️ — в боте: Баланс → Pro до конца Start.')}
      </p>
      <div className="row wrap">
        <button className="btn primary" onClick={() => void api.open(BOT_URL)}>
          {t('Перейти на Pro за +250 ⭐️ в Telegram')}
        </button>
      </div>
    </section>
  )
}

/**
 * Local mode: a click on a cloud tab or feature opens this invitation. Signing in switches the app to Capri Cloud; the
 * login screen then shows the plan and its limits (Free 5-prompt test-drive → Start 250 ⭐️ → Pro 500 ⭐️).
 */
export function CloudModal({ onSignIn, onClose }: { onSignIn: () => void; onClose: () => void }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={t('Capri Cloud')} onClick={onClose}>
      <section className="card col cloud-modal" onClick={(e) => e.stopPropagation()}>
        <h2>☁️ Capri Cloud</h2>
        <p>
          {t(
            'Эта функция работает в Capri Cloud: Студия, синхронизация готовых работ, папки предметов с поиском по конспектам, Профиль и недельный банк запросов.'
          )}
        </p>
        <ul className="cloud-tiers">
          <li>{t('Free — бесплатный тест-драйв: 5 подсказок суфлёра в неделю')}</li>
          <li>{t('⭐ Start — 250 ⭐️ в месяц: общий банк для чата и суфлёра + резервы')}</li>
          <li>{t('🚀 Pro — 500 ⭐️ в месяц: максимальные лимиты, авто-импорт работ, PDF-шпаргалки')}</li>
        </ul>
        <div className="row wrap">
          <button className="btn primary" onClick={onSignIn}>
            {t('☁️ Войти через Telegram (Capri Cloud)')}
          </button>
          <button className="btn ghost" onClick={onClose}>
            {t('Остаться в локальном режиме')}
          </button>
        </div>
      </section>
    </div>
  )
}

/** Local mode notice: Whisper works out of the box, AI answers need the student's own key (set right here or in Settings). */
export function LocalNotice({ hasKey, onKeys, onCloud }: { hasKey: boolean; onKeys: () => void; onCloud: () => void }) {
  return (
    <div className={'card desk-banner local-notice' + (hasKey ? '' : ' warn')} role="status">
      <span>
        {hasKey
          ? t(
              '💻 Локальный режим: распознавание речи Whisper работает на этом компьютере, ответы пишет ваш собственный ключ ИИ. Серверы Capri не используются.'
            )
          : t(
              '💻 Локальный режим: распознавание речи Whisper работает сразу, но для ответов ИИ нужен ваш собственный API-ключ (OpenAI, Anthropic, Gemini или локальный Ollama / LM Studio).'
            )}
      </span>
      <div className="row wrap">
        {!hasKey && (
          <button className="btn primary sm" onClick={onKeys}>
            {t('Добавить свой ключ')}
          </button>
        )}
        <button className="btn ghost sm" onClick={onCloud}>
          {t('Capri Cloud')}
        </button>
      </div>
    </div>
  )
}
