import { useEffect, useMemo, useRef, useState } from 'react'
import type { AnswerEvent, AppSnapshot, ConvState, Settings } from '@shared/types'
import { api, km } from '../lib/api'
import { useSettingsFeed, useSnapshot } from '../lib/hooks'
import { setLang, t, tk } from '@shared/i18n'
import { pretty } from '../lib/keys'
import { bulletLines, Markdown, MarkdownInline } from '../lib/md'
import { ModeSwitch, RefinePills } from '../lib/defense'
import { ENDONYM, ENDONYM_SHORT } from '@shared/endonyms'
import { ANSWER_LANGS, REFINE_LABEL } from '@shared/modes'
import { WaitingCard } from './WaitingCard'

const COMPACT_MIN = 120
const COMPACT_MAX = 440

const STATE_LABEL: Partial<Record<ConvState, string>> = {
  listening: tk('Слушаю…'),
  partial_transcript: tk('Слушаю…'),
  question_pending: tk('Возможный вопрос'),
  question_confirmed: tk('Вопрос'),
  generating: tk('Генерирую…'),
  paused: tk('Пауза — захват остановлен'),
  stopped: tk('Сессия не запущена'),
  idle: tk('Сессия не запущена')
}

function provenance(a: AnswerEvent | undefined): string {
  if (!a || !a.model) return ''
  const parts = [a.model]
  if (a.firstTokenMs != null) parts.push(t('{v} с', { v: (a.firstTokenMs / 1000).toFixed(1) }))
  if (a.status === 'done') parts.push(a.usageCostUsd == null ? t('Цена неизвестна') : a.usageCostUsd === 0 ? t('локально') : `$${a.usageCostUsd.toFixed(4)}`)
  return parts.join(' · ')
}

function codeBlocks(text: string): string[] {
  return [...text.matchAll(/```[\w+-]*\n([\s\S]*?)```/g)].map((m) => m[1].trimEnd())
}

export function Overlay() {
  const [init, setInit] = useState<{
    snap: AppSnapshot
    settings: Settings
  } | null>(null)
  useEffect(() => {
    void api.state().then((s) => setInit({ snap: s.snapshot, settings: s.settings }))
  }, [])
  const snap = useSnapshot(init?.snap ?? null)
  const [settings] = useSettingsFeed(init?.settings ?? null)
  // I set the language during render, not in an effect, so the very first frame is already in the right language.
  if (settings) setLang(settings.uiLang)
  const [tab, setTab] = useState<'answer' | 'code' | 'questions'>('answer')
  const body = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const expandedNow = settings?.overlay.expanded ?? false
  const ready = !!(snap && settings)

  // I make compact mode follow the content so the answer is never silently cut off; expanded keeps the user's size.
  useEffect(() => {
    const el = inner.current
    if (!el || expandedNow) return
    let raf = 0
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const b = body.current
        if (!b) return
        const pad = b.offsetHeight - b.clientHeight + parseFloat(getComputedStyle(b).paddingTop) + parseFloat(getComputedStyle(b).paddingBottom)
        const want = Math.round(Math.min(COMPACT_MAX, Math.max(COMPACT_MIN, innerHeight - b.offsetHeight + el.offsetHeight + pad)))
        if (Math.abs(want - innerHeight) > 6) void api.overlay.fit(want)
      })
    })
    ro.observe(el)
    return () => {
      ro.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [expandedNow, ready])

  useEffect(() => {
    if (!settings) return
    document.documentElement.dataset.theme = settings.overlay.theme
    document.documentElement.style.setProperty('--fs', String(settings.overlay.fontScale))
    document.documentElement.style.setProperty('--bg-alpha', String(settings.overlay.opacity))
  }, [settings])

  useEffect(() => km.onScroll((dir) => body.current?.scrollBy({ top: dir * 140, behavior: 'smooth' })), [])

  const a = snap?.answers ?? {}
  const say = a.say ?? a.screen
  const deep = a.deep
  const refine = a.refine
  const codes = useMemo(
    () => [...codeBlocks(deep?.text ?? ''), ...codeBlocks(a.screen?.text ?? ''), ...codeBlocks(refine?.text ?? '')],
    [deep?.text, a.screen?.text, refine?.text]
  )

  if (!snap || !settings) return null
  const expanded = settings.overlay.expanded
  const q = snap.activeQuestion
  const live = snap.partial.remote || snap.partial.user
  const errorAns = [a.say, a.points, a.deep, a.screen, a.refine].find((x) => x?.status === 'error' || x?.status === 'blocked')
  const bullets = bulletLines(a.points?.text ?? '')
  // A refinement the student asked for takes the place of the points in the small overlay.
  const points = refine && !expanded ? [] : bullets.slice(0, expanded ? 5 : 3)
  const nextLang = ANSWER_LANGS[(ANSWER_LANGS.indexOf(settings.answerLang) + 1) % ANSWER_LANGS.length]

  const waitingCard = <WaitingCard snap={snap} autoAnswer={settings.autoAnswer} answerKey={settings.shortcuts.answerNow} />

  const toggleExpand = async () => {
    await api.overlay.expand(!expanded)
    await api.overlay.fit(expanded ? 230 : 560)
  }

  return (
    <div className={`ov ${expanded ? 'expanded' : ''} ${settings.teleprompter ? 'teleprompter' : ''}`}>
      <header className="ov-head">
        <span className={`dot ${snap.listening ? (snap.state === 'generating' || snap.answerPending ? 'busy' : 'ok') : snap.sessionId ? 'warn' : ''}`} />
        <span className="ov-state">{snap.answerPending ? t('Дослушиваю вопрос…') : t(STATE_LABEL[snap.state] ?? (q ? tk('Вопрос') : tk('Слушаю…')))}</span>
        {snap.status.protection.state === 'ok' && (
          <span className="ov-shield" title={snap.status.protection.label}>
            ◈
          </span>
        )}
        <span className="grow" />
        <button className="ov-btn" title={t('Ответить сейчас')} onClick={() => void api.session.answerNow()}>
          ↵
        </button>
        <button className="ov-btn" title={t('Следующий вопрос')} onClick={() => void api.session.next()}>
          ⟳
        </button>
        <button className="ov-btn" title={expanded ? t('Свернуть') : t('Развернуть')} onClick={() => void toggleExpand()}>
          {expanded ? '▭' : '⤢'}
        </button>
        <button className="ov-btn" title={t('Скрыть')} onClick={() => void api.overlay.toggle()}>
          ×
        </button>
      </header>

      {expanded && (
        <nav className="ov-tabs">
          <button className={tab === 'answer' ? 'on' : ''} onClick={() => setTab('answer')}>
            {t('Ответить')}
          </button>
          <button className={tab === 'code' ? 'on' : ''} onClick={() => setTab('code')}>
            {t('Код')} {codes.length ? `(${codes.length})` : ''}
          </button>
          <button className={tab === 'questions' ? 'on' : ''} onClick={() => setTab('questions')}>
            {t('Последние вопросы')}
          </button>
        </nav>
      )}

      <div className="ov-body" ref={body}>
        <div ref={inner}>
          {snap.budgetBlocked && (
            <div className="ov-alert">
              {snap.budgetBlocked}
              {t('. Платные запросы остановлены.')}
              <button className="ov-link" onClick={() => void api.approveBudget()}>
                {t('Продолжить сверх лимита')}
              </button>
            </div>
          )}

          {!q && waitingCard}

          {tab === 'answer' || !expanded ? (
            <>
              {q && (
                <div className="ov-q" title={q.text}>
                  {q.source === 'remote' ? '❝ ' : ''}
                  {q.text}
                  {q.revision > 1 && <span className="ov-rev"> {t('· уточнено')}</span>}
                </div>
              )}
              {!q && live && <div className="ov-q faint">{live}</div>}
              {say?.text ? (
                <div className="ov-say">
                  {say.kind === 'screen' ? (
                    <Markdown text={say.text} streaming={say.status === 'streaming'} />
                  ) : (
                    <MarkdownInline text={say.text} streaming={say.status === 'streaming'} />
                  )}
                  {say.status === 'streaming' && <span className="caret" />}
                </div>
              ) : q && (a.say?.status === 'streaming' || snap.state === 'generating') ? (
                <div className="ov-say faint">…</div>
              ) : null}
              {say?.text && <RefinePills of={say.kind === 'screen' ? 'screen' : 'say'} answer={say} active={refine} compact={!expanded} />}
              {refine && (
                <div className="ov-refine">
                  <div className="ov-refine-head">{refine.refine ? t(REFINE_LABEL[refine.refine.action]) : t('Уточнение')}</div>
                  {refine.text ? <Markdown text={refine.text} streaming={refine.status === 'streaming'} /> : <span className="faint">…</span>}
                </div>
              )}
              {points.length > 0 && settings.teleprompter && (
                <div className="ov-spoken">
                  {points.map((p, i) => (
                    <p key={i}>
                      <MarkdownInline text={p} streaming={a.points?.status === 'streaming' && i === bullets.length - 1} />
                    </p>
                  ))}
                </div>
              )}
              {points.length > 0 && !settings.teleprompter && (
                <ul className="ov-points">
                  {points.map((p, i) => (
                    <li key={i}>
                      <MarkdownInline text={p} streaming={a.points?.status === 'streaming' && i === bullets.length - 1} />
                    </li>
                  ))}
                </ul>
              )}
              {expanded && deep?.text && (
                <section className="ov-deep">
                  <Markdown text={deep.text} streaming={deep.status === 'streaming'} />
                </section>
              )}
              {expanded && q && !deep && (
                <button className="ov-link" onClick={() => void api.session.answerNow('deep')}>
                  {t('Подробнее')} →
                </button>
              )}
              {errorAns?.error && (
                <div className="ov-alert">
                  {errorAns.error.message}
                  {errorAns.error.detail ? <span className="faint"> — {errorAns.error.detail}</span> : null}
                </div>
              )}
              {snap.notice && <div className="ov-note">{snap.notice}</div>}
              {q && waitingCard}
              {!q && !live && !snap.pendingQuestions.length && snap.sessionId && (
                <div className="faint ov-hint">
                  {t('Жду вопрос.')} <kbd>{pretty(settings.shortcuts.answerNow)}</kbd> {t('— ответить сразу.')}
                </div>
              )}
              {!snap.sessionId && <div className="faint ov-hint">{t('Сессия не запущена')}</div>}
            </>
          ) : tab === 'code' ? (
            codes.length ? (
              codes.map((c, i) => (
                <div key={i} className="ov-code">
                  <button className="ov-link" onClick={() => void api.copy(c)}>
                    {t('Копировать')}
                  </button>
                  <pre>{c}</pre>
                </div>
              ))
            ) : (
              <div className="faint ov-hint">{t('Код появится после «Подробнее» или снимка экрана с режимом «с кодом».')}</div>
            )
          ) : (
            <ul className="ov-recent">
              {snap.recentQuestions.map((r) => (
                <li key={r.questionId}>{r.text}</li>
              ))}
              {!snap.recentQuestions.length && <li className="faint">{t('Пока пусто')}</li>}
            </ul>
          )}
        </div>
      </div>

      <footer className="ov-foot">
        <ModeSwitch value={settings.defenseMode} compact />
        <button
          className="ov-btn wide"
          lang={settings.answerLang}
          title={t('Язык ответа: {lang}', { lang: ENDONYM[settings.answerLang] })}
          onClick={() => void api.patchSettings({ answerLang: nextLang })}
        >
          {ENDONYM_SHORT[settings.answerLang]}
        </button>
        <button
          className="ov-btn"
          aria-pressed={settings.teleprompter}
          title={t('🗣 Живая речь / Суфлёр')}
          onClick={() => void api.patchSettings({ teleprompter: !settings.teleprompter })}
        >
          🗣
        </button>
        <button className="ov-btn" title={t('Ответить по картинке из буфера обмена')} onClick={() => void api.session.clipboardImage()}>
          📋
        </button>
        <span className="faint grow ov-prov">{provenance(refine ?? say ?? a.points)}</span>
        {snap.cost.unknownPriced > 0 && <span className="faint">{t('Цена неизвестна')}</span>}
      </footer>
    </div>
  )
}
