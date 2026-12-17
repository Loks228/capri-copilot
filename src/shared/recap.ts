import { locale, t } from './i18n'
import { MODE_ICON, MODE_LABEL, REFINE_LABEL } from './modes'
import type { RecapItem } from './types'

export interface RecapInput {
  course: string
  startedAt: number
  endedAt: number
  items: RecapItem[]
}

/** One line of model or speech text inside a heading: no line breaks, no heading marks of its own. */
function oneLine(s: string): string {
  return s.replace(/\s+/g, ' ').replace(/^#+\s*/, '').trim()
}

function time(at: number): string {
  return new Date(at).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })
}

/**
 * The defense recap as Markdown: every question with what was answered to it, in the order they were asked. It is
 * built from memory, so it works with history turned off; the student copies or saves it after the defense.
 */
export function buildRecap(r: RecapInput): string {
  const out: string[] = []
  const date = new Date(r.startedAt).toLocaleDateString(locale(), { year: 'numeric', month: '2-digit', day: '2-digit' })
  out.push(`# ${t('Конспект защиты — Capri CoPilot')}`)
  out.push('')
  const meta = [
    r.course && `**${t('Предмет')}:** ${oneLine(r.course)}`,
    `**${t('Дата')}:** ${date} ${time(r.startedAt)}–${time(r.endedAt)}`,
    `**${t('Вопросов')}:** ${r.items.length}`
  ].filter(Boolean)
  out.push(meta.join(' · '))
  if (!r.items.length) {
    out.push('', `_${t('В этой сессии ещё не было ответов.')}_`)
    return out.join('\n') + '\n'
  }
  r.items.forEach((item, i) => {
    out.push('', `## ${i + 1}. ${oneLine(item.question) || '—'}`, '')
    out.push(`_${MODE_ICON[item.mode]} ${t(MODE_LABEL[item.mode])} · ${time(item.at)}_`)
    const { say, points, deep, screen } = item.answers
    if (say) out.push('', `**${t('Ответ')}:** ${say.trim()}`)
    if (screen) out.push('', `**${t('Ответ по изображению')}:**`, '', screen.trim())
    if (points) out.push('', `**${t('Тезисы')}:**`, '', points.trim())
    if (deep) out.push('', `**${t('Подробнее')}:**`, '', deep.trim())
    for (const r of item.refinements) out.push('', `**${t(REFINE_LABEL[r.action])}:**`, '', r.text.trim())
  })
  out.push('', '---', `_${t('Подготовлено Capri CoPilot по вашим материалам. Проверьте факты, прежде чем учить по этому конспекту.')}_`)
  return out.join('\n') + '\n'
}
