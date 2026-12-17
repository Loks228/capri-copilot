import { useEffect, useState } from 'react'
import { ENDONYM } from '@shared/endonyms'
import { ANSWER_LANGS, DEFENSE_MODES, MODE_HINT, MODE_ICON, MODE_LABEL } from '@shared/modes'
import type { AsrStatus, ImportReport, Lang, ProviderConfig } from '@shared/types'
import { api, type ProviderTestReport } from '../lib/api'
import { useAsync, useSnapshot } from '../lib/hooks'
import { setLang, t, tk } from '@shared/i18n'
import type { Ctx } from './App'
import { AsrInstaller, AsrLangOptions, DeviceSettings } from './settings/AudioTab'
import { ModelSelect, ProviderForm, TestResult } from './settings/Providers'
import { Toggle, UiLangSelect } from './ui'

const STEPS = [tk('Язык'), tk('Звук'), tk('Распознавание'), tk('Модель'), tk('Материалы'), tk('Проверка'), tk('Согласие')]

export function Onboarding({ ctx, asr }: { ctx: Ctx; asr: AsrStatus | null }) {
  const [step, setStep] = useState(0)
  const started = useState(() => Date.now())[0]
  const next = () => setStep((s) => Math.min(STEPS.length - 1, s + 1))
  const back = () => setStep((s) => Math.max(0, s - 1))
  // I take capture consent from the user's explicit «Далее» on the audio step, for exactly the sources left switched on; «Пропустить» grants nothing.
  const accept = async () => {
    if (step === 1) await ctx.patch({ consent: { mic: ctx.settings.audio.captureMic, system: ctx.settings.audio.captureSystem } })
    next()
  }

  return (
    <div className="onb">
      <div className="onb-card card">
        <div className="row between">
          <div className="brand">
            <span className="brand-mark">
              C<i />
            </span>
            <span>Capri CoPilot</span>
          </div>
          <span className="faint small">{t('Шаг {v} из {n}', { v: step + 1, n: STEPS.length })}</span>
        </div>
        <div className="onb-steps">
          {STEPS.map((s, i) => (
            <span key={s} className={i === step ? 'on' : i < step ? 'done' : ''}>
              {t(s)}
            </span>
          ))}
        </div>
        <div className="onb-body">
          {step === 0 && <StepLang ctx={ctx} />}
          {step === 1 && <StepAudio ctx={ctx} />}
          {step === 2 && <StepAsr ctx={ctx} asr={asr} />}
          {step === 3 && <StepModel ctx={ctx} />}
          {step === 4 && <StepStudy ctx={ctx} />}
          {step === 5 && <StepTest ctx={ctx} />}
          {step === 6 && <StepConsent ctx={ctx} started={started} />}
        </div>
        <div className="row">
          {step > 0 && (
            <button className="btn ghost" onClick={back}>
              {t('Назад')}
            </button>
          )}
          <span className="grow" />
          {step < STEPS.length - 1 && (
            <>
              {step > 0 && (
                <button className="btn ghost" onClick={next}>
                  {t('Пропустить')}
                </button>
              )}
              <button className="btn primary" onClick={() => void accept()}>
                {t('Далее')}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function StepLang({ ctx }: { ctx: Ctx }) {
  return (
    <div className="col" style={{ gap: 16 }}>
      <h1>{t('Добро пожаловать в Capri CoPilot')}</h1>
      <p className="muted" style={{ margin: 0 }}>
        {t(
          'Помощник слушает защиту, вовремя замечает вопрос преподавателя и показывает короткий ответ с опорой на ваш код, отчёт и конспекты. Распознавание речи — на этом компьютере, модель для ответов вы выбираете сами.'
        )}
      </p>
      <div className="grid2">
        <label className="field">
          <span>{t('Язык интерфейса')}</span>
          <UiLangSelect
            value={ctx.settings.uiLang}
            onChange={(l) => {
              setLang(l)
              // Chinese is an interface language only; speech recognition keeps its own ru/uk/en choice.
              void ctx.patch(l === 'zh' ? { uiLang: l } : { uiLang: l, asr: { language: l } })
            }}
          />
        </label>
        <label className="field">
          <span>{t('Язык ответов')}</span>
          <select className="input" value={ctx.settings.answerLang} onChange={(e) => void ctx.patch({ answerLang: e.target.value as Lang })}>
            {ANSWER_LANGS.map((l) => (
              <option key={l} value={l}>
                {ENDONYM[l]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{t('Язык разговора')}</span>
          <select className="input" value={ctx.settings.asr.language} onChange={(e) => void ctx.patch({ asr: { language: e.target.value as 'auto' } })}>
            <AsrLangOptions />
          </select>
        </label>
      </div>
      <div className="small faint">{t('Займёт около 3 минут. Любой шаг можно пропустить и настроить позже.')}</div>
    </div>
  )
}

function StepAudio({ ctx }: { ctx: Ctx }) {
  return (
    <div className="col" style={{ gap: 14 }}>
      <h2>{t('Звук: вы и преподаватель — раздельно')}</h2>
      <p className="muted small" style={{ margin: 0 }}>
        {t('Микрофон — это вы (и аудитория, если защита очная). Системный звук — голос преподавателя из Zoom, Meet, Teams или браузера, если защита онлайн.')}
      </p>
      <DeviceSettings ctx={ctx} />
    </div>
  )
}

function StepAsr({ ctx, asr }: { ctx: Ctx; asr: AsrStatus | null }) {
  return (
    <div className="col" style={{ gap: 14 }}>
      <h2>{t('Распознавание речи')}</h2>
      <p className="muted small" style={{ margin: 0 }}>
        {t(
          'Работает локально (whisper.cpp): аудио не покидает компьютер. Нужно один раз скачать движок и модель — размер и проверка контрольной суммы показаны ниже.'
        )}
      </p>
      <AsrInstaller ctx={ctx} asr={asr} compact />
      <div className="small faint">{t('Без распознавания можно вводить вопросы текстом.')}</div>
    </div>
  )
}

function StepModel({ ctx }: { ctx: Ctx }) {
  const [providers, reload] = useAsync(() => api.providers.list(), [])
  const [adding, setAdding] = useState(false)
  const [test, setTest] = useState<ProviderTestReport | null>(null)
  const [busy, setBusy] = useState(false)
  const quick = ctx.settings.roles.quick_answer
  const p = providers?.find((x) => x.id === quick?.providerId) ?? providers?.[0]

  const choose = async (prov: ProviderConfig, model: string) => {
    await ctx.patch({
      roles: { quick_answer: { providerId: prov.id, model }, deep_answer: { providerId: prov.id, model }, vision: { providerId: prov.id, model } }
    })
    setTest(null)
  }

  return (
    <div className="col" style={{ gap: 14 }}>
      <h2>{t('Модель для ответов')}</h2>
      <p className="muted small" style={{ margin: 0 }}>
        {t('Свой ключ (BYOK) или локальная модель. Ollama работает без интернета и без ключа.')}
      </p>
      {(!providers?.length || adding) && (
        <ProviderForm
          presets={ctx.init.presets}
          onSaved={() => {
            setAdding(false)
            reload()
          }}
          onCancel={providers?.length ? () => setAdding(false) : undefined}
        />
      )}
      {p && !adding && (
        <div className="col">
          <div className="row">
            <b className="grow">{p.label}</b>
            <button className="btn sm ghost" onClick={() => setAdding(true)}>
              {t('Другой провайдер')}
            </button>
          </div>
          <ModelSelect providerId={p.id} value={quick?.providerId === p.id ? quick.model : ''} onChange={(m) => void choose(p, m)} />
          <button
            className="btn"
            disabled={!quick?.model || busy}
            onClick={async () => {
              setBusy(true)
              try {
                setTest(await api.providers.test(quick!.providerId, quick!.model))
              } finally {
                setBusy(false)
              }
            }}
          >
            {busy ? t('Проверяю текст и изображение…') : t('Проверить соединение')}
          </button>
          <TestResult r={test} />
          {test?.vision && !test.vision.ok && (
            <div className="small muted">{t('Снимки экрана будут распознаваться локальным OCR. Отдельную vision-модель можно выбрать в настройках.')}</div>
          )}
        </div>
      )}
    </div>
  )
}

function StepStudy({ ctx }: { ctx: Ctx }) {
  const [courses, reload] = useAsync(() => api.profiles.list(), [])
  const [docs, reloadDocs] = useAsync(() => api.knowledge.list(ctx.settings.activeProfileId), [ctx.settings.activeProfileId])
  const [err, setErr] = useState<string | null>(null)
  const [name, setName] = useState<string | null>(null)
  const p = courses?.find((x) => x.id === ctx.settings.activeProfileId) ?? courses?.[0]
  if (!p) return null
  const add = async (op: () => Promise<ImportReport | null>) => {
    setErr(null)
    try {
      const r = await op()
      if (r?.skipped.length)
        setErr(
          r.skipped
            .slice(0, 5)
            .map((x) => `${x.name} — ${x.reason}`)
            .join('\n')
        )
      reloadDocs()
    } catch (e) {
      setErr((e as Error).message)
    }
  }
  const rename = async () => {
    if (name === null || !name.trim()) return
    await api.profiles.rename(p.id, name)
    setName(null)
    reload()
  }
  return (
    <div className="col" style={{ gap: 14 }}>
      <h2>{t('Что будете защищать?')}</h2>
      <div className="preset-grid">
        {DEFENSE_MODES.map((m) => (
          <button key={m} className={`preset ${ctx.settings.defenseMode === m ? 'on' : ''}`} onClick={() => void ctx.patch({ defenseMode: m })}>
            <b>
              {MODE_ICON[m]} {t(MODE_LABEL[m])}
            </b>
            <span className="small muted">{t(MODE_HINT[m])}</span>
          </button>
        ))}
      </div>
      <label className="field">
        <span>{t('Профиль предмета')}</span>
        <input className="input" value={name ?? p.name} onChange={(e) => setName(e.target.value)} onBlur={() => void rename()} />
      </label>
      <div className="row wrap">
        <button className="btn" onClick={() => void add(() => api.knowledge.import(p.id))}>
          {t('Добавить файлы')}
        </button>
        <button className="btn ghost" onClick={() => void add(() => api.knowledge.importFolder(p.id))}>
          {t('Добавить папку')}
        </button>
      </div>
      {err && <div className="banner error small pre">{err}</div>}
      {docs?.slice(0, 8).map((d) => (
        <div key={d.id} className="small">
          ✓ {d.name}
        </div>
      ))}
      {docs && docs.length > 8 && <div className="small faint">{t('…и ещё {n}', { n: docs.length - 8 })}</div>}
      <div className="small muted">
        {t(
          'Ответы о вашей работе строятся только на загруженных материалах: коде, отчёте, конспектах. Задание и вопросы к модулю можно добавить позже на странице «Учебный контекст».'
        )}
      </div>
    </div>
  )
}

function StepTest({ ctx }: { ctx: Ctx }) {
  const snap = useSnapshot(ctx.init.snapshot)
  const [typed, setTyped] = useState('')
  const [left, setLeft] = useState<number | null>(null)
  useEffect(() => {
    if (left === null || left <= 0) return
    const id = setTimeout(() => setLeft((l) => (l ?? 1) - 1), 1000)
    return () => clearTimeout(id)
  }, [left])
  useEffect(() => {
    if (left === 0) void api.session.stop()
  }, [left])
  useEffect(
    () => () => {
      void api.session.stop()
    },
    []
  )
  const a = snap?.answers.say
  return (
    <div className="col" style={{ gap: 14 }}>
      <h2>{t('Проверка за 30 секунд')}</h2>
      <p className="muted small" style={{ margin: 0 }}>
        {t('Нажмите «Начать» и задайте вопрос вслух, например: «Что такое идемпотентность в REST?» — или введите его. Появится окно подсказок.')}
      </p>
      <div className="row">
        <button
          className="btn primary"
          disabled={left !== null && left > 0}
          onClick={async () => {
            await api.session.start('practice')
            setLeft(30)
          }}
        >
          {left && left > 0 ? t('Идёт проверка… {left} с', { left }) : t('Начать')}
        </button>
        <input
          className="input grow"
          placeholder={t('Задать вопрос текстом')}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && typed.trim() && (void api.session.askTyped(typed), setTyped(''))}
        />
      </div>
      {snap && (
        <div className="card col" style={{ background: 'var(--surface-2)' }}>
          <div className="small muted">{t('Распознано: {v}', { v: snap.partial.user || snap.segments.at(-1)?.text || '—' })}</div>
          {snap.activeQuestion && <b>{snap.activeQuestion.text}</b>}
          {a && (
            <div style={{ fontSize: 17 }}>
              {a.text || '…'}
              {a.firstTokenMs != null && (
                <div className="faint small">
                  {t('{provider} · {model} · первый токен {v} с', { provider: a.provider, model: a.model, v: (a.firstTokenMs / 1000).toFixed(1) })}
                </div>
              )}
              {a.error && (
                <div className="banner error small">
                  {a.error.message} {a.error.detail}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function StepConsent({ ctx, started }: { ctx: Ctx; started: number }) {
  // Measured once, when this last step opens: the clock is not read on every render.
  const [minutes] = useState(() => Math.max(1, Math.round((Date.now() - started) / 60000)))
  const c = ctx.settings.consent
  const [agree, setAgree] = useState(c.participants)
  const finish = async () => {
    const quick = ctx.settings.roles.quick_answer
    const local = quick
      ? ctx.init.presets && (await api.providers.list()).some((p) => p.id === quick.providerId && /127\.0\.0\.1|localhost/.test(p.baseUrl))
      : false
    await ctx.patch({
      onboarded: true,
      autoAnswer: local,
      consent: { ...c, participants: true, acceptedAt: Date.now() }
    })
  }
  return (
    <div className="col" style={{ gap: 14 }}>
      <h2>{t('Последнее: согласие и честность')}</h2>
      <div className="banner">
        {t(
          'Используйте AI-подсказки только там, где это разрешают правила курса и преподаватель, — например, чтобы готовиться и репетировать защиту. Записывать звук можно только с согласия участников. Capri CoPilot не обходит прокторинг и средства контроля и не обещает невидимости.'
        )}
      </div>
      <Toggle
        on={c.history}
        onChange={(v) => void ctx.patch({ consent: { history: v } })}
        label={t('Сохранять историю сессий на этом компьютере')}
        hint={t('Можно удалить в любой момент. Без истории нет восстановления после сбоя.')}
      />
      <Toggle on={c.screen} onChange={(v) => void ctx.patch({ consent: { screen: v } })} label={t('Разрешить снимки экрана по моей команде')} />
      <Toggle
        on={c.cloud}
        onChange={(v) => void ctx.patch({ consent: { cloud: v } })}
        label={t('Разрешить отправку в облачную модель')}
        hint={t('Нужно, только если модель для ответов — не на этом компьютере. Уходит вопрос, недавний транскрипт и подходящие фрагменты документов.')}
      />
      <label className="row">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
        <span>{t('Я понимаю и буду сообщать участникам о записи и AI-обработке')}</span>
      </label>
      <div className="row">
        <span className="faint small grow">{t('Настройка заняла {v} мин.', { v: minutes })}</span>
        <button className="btn primary" disabled={!agree} onClick={() => void finish()}>
          {t('Готово')}
        </button>
      </div>
    </div>
  )
}
