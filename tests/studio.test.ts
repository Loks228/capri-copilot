import { describe, expect, it } from 'vitest'
import { TIER_COMPARE } from '@shared/copilot'
import { renewScript, studioAllows, studioOrigin, studioRect, studioScreen, studioUrl } from '../src/main/studio'

describe('«Студія Capri» view', () => {
  it('accepts only a plain https Studio address from the server', () => {
    expect(studioOrigin('https://capri.example.com/app/')).toBe('https://capri.example.com')
    expect(studioOrigin('http://capri.example.com')).toBeNull()
    expect(studioOrigin('https://user:pw@capri.example.com')).toBeNull()
    expect(studioOrigin('https://capri.example.com/#x')).toBeNull()
    expect(studioOrigin('javascript:alert(1)')).toBeNull()
    expect(studioOrigin(42)).toBeNull()
    expect(studioOrigin('https://' + 'a'.repeat(400) + '.com')).toBeNull()
  })

  it('puts the desktop token in the fragment (never sent to a server) and the tab in ?screen=', () => {
    const u = new URL(studioUrl('https://capri.example.com/', 'profile', 'cdt1.abc.def'))
    expect(u.searchParams.get('screen')).toBe('profile')
    expect(u.hash).toBe('#cdt=cdt1.abc.def')
    expect(u.search).not.toContain('cdt1')
  })

  it('lets the Studio session reach only its own origin and the Telegram Mini App script', () => {
    const o = 'https://capri.example.com'
    expect(studioAllows('https://capri.example.com/webhook/capri-app', o)).toBe(true)
    expect(studioAllows('https://telegram.org/js/telegram-web-app.js', o)).toBe(true)
    expect(studioAllows('https://telegram.org/evil', o)).toBe(false)
    expect(studioAllows('https://capri.example.com.evil.io/x', o)).toBe(false)
    expect(studioAllows('http://capri.example.com/x', o)).toBe(false)
    expect(studioAllows('https://api.openai.com/v1', o)).toBe(false)
    expect(studioAllows('data:image/png;base64,AA', o)).toBe(true)
  })

  it('validates what the renderer sends: bounds and the tab name', () => {
    expect(studioRect({ x: 10.4, y: 20, width: 800, height: 600 })).toEqual({ x: 10, y: 20, width: 800, height: 600 })
    expect(studioRect({ x: -1, y: 0, width: 800, height: 600 })).toBeNull()
    expect(studioRect({ x: 0, y: 0, width: 10, height: 600 })).toBeNull()
    expect(studioRect({ x: 0, y: 0, width: 'a', height: 600 })).toBeNull()
    expect(studioRect(null)).toBeNull()
    expect(studioScreen('bank')).toBe('bank')
    expect(studioScreen('admin')).toBe('chat')
  })

  it('renews the token inside the open page as a JSON string literal (no script injection)', () => {
    const s = renewScript('cdt1."),alert(1),("')
    expect(s).toContain(JSON.stringify('cdt1."),alert(1),("'))
    expect(s.startsWith('try{sessionStorage.setItem("capri.cdt",')).toBe(true)
  })

  it('tier table: Start with both keys < Pro without keys < Pro with keys on every line', () => {
    expect(TIER_COMPARE.map((r) => [r.start, r.pro, r.proKeys])).toEqual([
      [30, 35, 53],
      [160, 180, 270],
      [120, 150, 225],
      [200, 300, 450]
    ])
  })
})
