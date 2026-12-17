import type { StudioRect, StudioScreen } from '@shared/copilot'

/**
 * «💬 Студія Capri»: the Capri Academy Mini App inside the dashboard. The dashboard renderer has no network (lockDownSessions
 * + CSP), so the Studio is a separate WebContentsView with its own in-memory session ('capri-studio'), no preload, sandboxed,
 * that may reach only the Studio origin (and telegram.org for the Mini App script). It signs in with a 2-hour desktop token
 * signed by the Capri Academy server; the token goes in the URL fragment, which no server log sees.
 */
export const STUDIO_PARTITION = 'capri-studio'
export const STUDIO_SCREENS: StudioScreen[] = ['chat', 'subjects', 'bank', 'profile']

/** The Studio address the server gave, checked: https only, no credentials, no fragment of its own. */
export function studioOrigin(url: unknown): string | null {
  if (typeof url !== 'string' || url.length > 300) return null
  try {
    const u = new URL(url)
    if (u.protocol !== 'https:' || u.username || u.password || u.hash) return null
    return u.origin
  } catch {
    return null
  }
}

export function studioUrl(base: string, screen: StudioScreen, token: string): string {
  const u = new URL(base)
  u.searchParams.set('screen', screen)
  u.hash = 'cdt=' + token
  return u.toString()
}

/** What the Studio session may load: its own origin and the Telegram Mini App script. Everything else is cancelled. */
export function studioAllows(url: string, origin: string): boolean {
  if (url.startsWith('data:') || url.startsWith('blob:')) return true
  try {
    const u = new URL(url)
    if (u.origin === origin) return true
    return u.protocol === 'https:' && u.hostname === 'telegram.org' && u.pathname.startsWith('/js/')
  } catch {
    return false
  }
}

export function studioRect(v: unknown): StudioRect | null {
  if (!v || typeof v !== 'object') return null
  const r = v as Record<string, unknown>
  const n = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? Math.round(x) : NaN)
  const out = { x: n(r.x), y: n(r.y), width: n(r.width), height: n(r.height) }
  if (Object.values(out).some((x) => Number.isNaN(x) || x < 0 || x > 20000)) return null
  if (out.width < 50 || out.height < 50) return null
  return out
}

export function studioScreen(v: unknown): StudioScreen {
  return STUDIO_SCREENS.includes(v as StudioScreen) ? (v as StudioScreen) : 'chat'
}

/** The token as the Mini App stores it; set again in the page on renewal, so the Studio keeps its state. */
export function renewScript(token: string): string {
  return 'try{sessionStorage.setItem("capri.cdt",' + JSON.stringify(token) + ')}catch(e){}'
}
