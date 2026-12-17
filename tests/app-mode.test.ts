import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, sanitizeSettings } from '../src/main/storage/settings'
import { deskOf, isFiller } from '../src/shared/copilot'

describe('Capri Cloud vs local mode (owner decisions 2026-12-17)', () => {
  it('a fresh install has not chosen; only cloud or local survive a hand-edited file', () => {
    expect(DEFAULT_SETTINGS.appMode).toBeNull()
    expect(sanitizeSettings({ ...DEFAULT_SETTINGS, appMode: 'local' }).appMode).toBe('local')
    expect(sanitizeSettings({ ...DEFAULT_SETTINGS, appMode: 'cloud' }).appMode).toBe('cloud')
    expect(sanitizeSettings({ ...DEFAULT_SETTINGS, appMode: 'admin' as never }).appMode).toBeNull()
  })

  it('the App API copilot block becomes the desk state; junk is safe', () => {
    const d = deskOf({
      tier: 'start',
      reason: 'key_invalid',
      azure: 'invalid',
      message: '⚠️ Твій API-ключ недійсний або відкликаний. Онови його у вкладці Профіль, щоб продовжити',
      pool: { copilot_left: 85, shared: { left: 55 }, copilot_reserve: { left: 30 } },
      features: { cue: 'ok' }
    })
    expect(d?.access).toMatchObject({ tier: 'start', reason: 'key_invalid', azure: 'invalid' })
    expect(d?.pool?.copilot_left).toBe(85)
    expect(deskOf(null)).toBeNull()
    expect(deskOf({ tier: 'admin', reason: 'x' })?.access).toMatchObject({ tier: 'free', reason: '' })
  })

  it('filler phrases under 3 words are not sent to the server', () => {
    expect(isFiller('ну так')).toBe(true)
    expect(isFiller('  окей  ')).toBe(true)
    expect(isFiller('Чому період не залежить від маси?')).toBe(false)
    expect(isFiller('Поясніть рекурсію')).toBe(false) // two words, but a real question
  })
})
