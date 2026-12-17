import { t } from '@shared/i18n'
import type { AppSnapshot } from '@shared/types'
import { api } from '../lib/api'
import { pretty } from '../lib/keys'

/** While an answer is on screen a new question waits below it instead of replacing it. */
export function WaitingCard({ snap, autoAnswer, answerKey }: { snap: AppSnapshot; autoAnswer: boolean; answerKey: string }) {
  const { pendingQuestions, waiting } = snap
  const turn = autoAnswer ? waiting[0] : waiting.at(-1)
  const next = snap.activeQuestion ? (pendingQuestions.find((c) => c.questionId === turn) ?? pendingQuestions.findLast((c) => c.held)) : pendingQuestions.at(-1)
  if (!next) return null
  const key = answerKey ? <kbd>{pretty(answerKey)}</kbd> : null
  // The key takes the last one, which need not be the one shown.
  const byKey = next.questionId === waiting.at(-1)
  return (
    <div className="ov-cand">
      <span className="faint">{next.held ? t('Новый вопрос') : t('Возможный вопрос')}:</span> {next.text}
      <span className="row" style={{ marginTop: 6 }}>
        <button className="ov-link" onClick={() => void api.session.confirm(next.questionId)}>
          {next.held ? t('Ответить') : t('Это вопрос')} {byKey && key}
        </button>
        <button className="ov-link faint" onClick={() => void api.session.dismiss(next.questionId)}>
          {t('Нет')}
        </button>
      </span>
      {waiting.length > 1 && (
        <div className="faint">
          {t('Ждут вопросы: {n}', { n: waiting.length })}
          {!byKey && key && (
            <>
              {' · '}
              {key} {t('— ответить на последний, остальные снять')}
            </>
          )}
        </div>
      )}
    </div>
  )
}
