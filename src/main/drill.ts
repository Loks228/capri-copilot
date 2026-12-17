import { createHash } from 'node:crypto'
import { DRILL_MIN_ITEMS, parseDrill } from '@shared/drill'
import { t } from '@shared/i18n'
import type { AppError, DefenseMode, Drill, DrillBusy, DrillView, Lang, ModelRole, Profile, Settings } from '@shared/types'
import type { BudgetManager } from './budget/budget'
import { estimateTokens, planContext } from './context/budget'
import { buildDrillPrompt } from './context/prompt'
import type { PromptTemplates } from './context/templates'
import { Bm25Index } from './context/retrieval'
import { isContextOverflow, ProviderError, toAppError } from './providers/errors'
import { runStream } from './providers/runner'
import type { ResolvedTarget } from './session/manager'
import type { Db } from './storage/db'

// The pre-defense drill: before the defense the student asks for the questions the professor will most likely ask about
// the open workspace, with short answers to say. It is one request outside any session, with the same gates as an
// answer: a chosen model, offline mode, consent to send materials to the cloud, the spending limits.

export interface DrillDeps {
  settings(): Settings
  db: Db
  /** The open workspace. */
  profile(): Profile
  /** The prompt texts of the verified Capri Academy session; null while nobody is signed in or the envelope is out of date. */
  templates(): PromptTemplates | null
  resolve(role: ModelRole): ResolvedTarget | null
  fallback(role: ModelRole, excludeProviderId: string): ResolvedTarget | null
  budget: BudgetManager
  newId(): string
  now(): number
  log(kind: string, data: unknown): void
  /** The drill started or ended: the dashboard shows it, also after the student left the page and came back. */
  changed(busy: DrillBusy | null): void
  outcome?(providerId: string, model: string, ok: boolean): void
}

/** Errors with a message for the student; the IPC layer passes it on (redacted). */
export class DrillError extends Error {}

/** What the drill was made from. Re-importing a file gives it a new id, so a changed file changes the basis too. */
export function drillBasis(profile: Pick<Profile, 'assignment' | 'notes'>, docIds: string[], mode: DefenseMode, lang: Lang): string {
  const data = JSON.stringify([[...docIds].sort(), profile.assignment.trim(), profile.notes.trim(), mode, lang])
  return createHash('sha256').update(data).digest('hex').slice(0, 32)
}

function failure(err: AppError): DrillError {
  return new DrillError(err.detail ? `${err.message} — ${err.detail}` : err.message)
}

export class DrillRunner {
  private run: (DrillBusy & { ctrl: AbortController }) | null = null

  constructor(private readonly d: DrillDeps) {}

  get busy(): DrillBusy | null {
    return this.run && { profileId: this.run.profileId, startedAt: this.run.startedAt }
  }

  /** The drill of the open workspace, and whether it still matches what the workspace holds now. */
  view(): DrillView {
    const p = this.d.profile()
    const s = this.d.settings()
    const docs = this.d.db.listDocs(p.id)
    const saved = this.d.db.getDrill(p.id)
    return {
      drill: saved?.drill ?? null,
      stale:
        !!saved &&
        saved.basis !==
          drillBasis(
            p,
            docs.map((x) => x.id),
            s.defenseMode,
            s.answerLang
          ),
      empty: !docs.length && !p.assignment.trim() && !p.notes.trim(),
      busy: this.busy
    }
  }

  cancel(): void {
    this.run?.ctrl.abort()
  }

  /** Makes and saves a drill for the open workspace. Null when it was cancelled or the workspace was deleted meanwhile. */
  async generate(): Promise<Drill | null> {
    if (this.run) throw new DrillError(t('Прогон уже готовится — дождитесь его или отмените.'))
    const profile = this.d.profile()
    const s = this.d.settings()
    const materials = this.d.db.materialsForProfile(profile.id)
    if (!materials.length && !profile.assignment.trim() && !profile.notes.trim())
      throw new DrillError(t('Добавьте файлы, задание или заметки — без них не из чего готовить вопросы.'))

    // A long, careful answer: the model for detailed answers, as for «more».
    const role: ModelRole = 'deep_answer'
    const initial = this.d.resolve(role) ?? this.d.resolve('quick_answer')
    if (!initial) throw new DrillError(t('Не выбрана модель для ответов — откройте «Провайдеры»'))
    if (!initial.isLocal && s.offline) throw new DrillError(t('Офлайн-режим: эта модель работает в облаке'))
    if (!initial.isLocal && !s.consent.cloud)
      throw new DrillError(`${t('Отправка в облако не разрешена')}: ${t('включите её в «Приватность» или выберите локальную модель')}`)

    const templates = this.d.templates()
    if (!templates) throw new DrillError(t('Войдите через Telegram: ответы и прогон доступны с Capri Academy Pro'))
    const mode = s.defenseMode
    const lang = s.answerLang
    const basis = drillBasis(
      profile,
      materials.map((m) => m.id),
      mode,
      lang
    )
    const chunks = this.d.db.chunksForProfile(profile.id)
    const index = chunks.length ? new Bm25Index(chunks) : null
    const reserved = estimateTokens(profile.assignment) + estimateTokens(profile.notes)
    // Without a question, the excerpts of files that do not fit whole are the ones closest to the assignment.
    const query = `${profile.assignment}\n${profile.notes}`.slice(0, 4000)
    let budgetTokens = s.contextBudget
    const build = () =>
      buildDrillPrompt(
        { mode, profile, answerLang: lang, materials: planContext({ materials, index, question: query, mode, budgetTokens, reserved }) },
        templates
      )
    let prompt = build()
    let shrunk = false

    const ctrl = new AbortController()
    this.run = { profileId: profile.id, startedAt: this.d.now(), ctrl }
    this.d.changed(this.busy)
    let target: ResolvedTarget = initial
    let fellBack = false
    try {
      while (true) {
        const gate = this.d.budget.canStart(target.isLocal)
        if (!gate.ok) {
          throw new DrillError(
            gate.reason === 'rate' || gate.reason === 'concurrency' ? t('Лимит запросов приложения — подождите или увеличьте лимит') : gate.reason
          )
        }
        const slot = target
        let held = true
        const release = (usage: { inputTokens: number; outputTokens: number } | null): number | null => {
          if (!held) return null
          held = false
          return this.d.budget.end(slot.cfg.id, slot.model, slot.isLocal, usage)
        }
        this.d.budget.begin()
        let streamed = false
        try {
          const res = await runStream(
            target.adapter,
            { model: target.model, messages: prompt.messages, maxTokens: prompt.maxTokens, temperature: prompt.temperature },
            ctrl.signal,
            {
              onText: () => {
                streamed = true
              }
            },
            { timeoutMs: target.cfg.timeoutMs }
          )
          const cost = release(res.usage)
          this.d.db.addUsage(this.d.newId(), null, target.cfg.id, target.model, res.usage.inputTokens, res.usage.outputTokens, cost)
          const items = parseDrill(res.text)
          this.d.outcome?.(target.cfg.id, target.model, !!res.text.trim())
          if (items.length < DRILL_MIN_ITEMS) {
            // Only sizes: the text is about the student's own work.
            this.d.log('drill_unparsed', { provider: target.cfg.id, model: target.model, chars: res.text.length, items: items.length, usage: res.usage })
            throw new DrillError(
              res.text.trim()
                ? t('Модель ответила не в том формате — запустите прогон ещё раз или выберите другую модель.')
                : `${t('Модель вернула пустой ответ')}: ${t('лимит мог уйти на размышления — повторите или выберите другую модель')}`
            )
          }
          // The workspace may have been deleted while the model was writing.
          if (!this.d.db.listProfiles().some((p) => p.id === profile.id)) return null
          const drill: Drill = { profileId: profile.id, createdAt: this.d.now(), mode, lang, model: target.model, items }
          this.d.db.saveDrill(drill, basis)
          this.d.log('drill_done', { provider: target.cfg.id, model: target.model, items: items.length, latencyMs: res.latencyMs })
          return drill
        } catch (e) {
          release(null)
          if (e instanceof DrillError) throw e
          const err = e instanceof ProviderError ? e.appError : toAppError(e)
          if (err.code === 'cancelled') return null
          // The model's context is smaller than the budget: once more with a quarter of the materials.
          if (!shrunk && !streamed && isContextOverflow(err)) {
            shrunk = true
            budgetTokens = Math.max(1000, Math.floor(budgetTokens / 4))
            prompt = build()
            this.d.log('context_overflow', { provider: target.cfg.id, model: target.model, budgetTokens, drill: true })
            continue
          }
          this.d.outcome?.(target.cfg.id, target.model, false)
          this.d.log('drill_error', { provider: target.cfg.id, model: target.model, code: err.code, status: err.status, detail: err.detail })
          const spare =
            !fellBack && !streamed && ['timeout', 'server', 'rate_limit', 'network'].includes(err.code) ? this.d.fallback(role, target.cfg.id) : null
          // The cloud consent gate holds for the fallback too: a local failure must not send the materials to the cloud.
          const now = this.d.settings()
          const fb = spare && (spare.isLocal || (now.consent.cloud && !now.offline)) ? spare : null
          if (fb) {
            target = fb
            fellBack = true
            continue
          }
          throw failure(err)
        }
      }
    } finally {
      this.run = null
      this.d.changed(null)
    }
  }
}
