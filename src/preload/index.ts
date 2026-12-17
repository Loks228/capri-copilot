import { contextBridge, ipcRenderer, webUtils } from 'electron'

// Only importDropped below may send paths for import: through the generic invoke a page could name any file.
const PRIVATE = new Set(['km:knowledge:importDropped'])

async function invoke<T>(channel: string, ...args: unknown[]): Promise<T> {
  if (PRIVATE.has(channel)) throw new Error('not allowed')
  return call<T>(channel, ...args)
}

async function call<T>(channel: string, ...args: unknown[]): Promise<T> {
  const r = (await ipcRenderer.invoke(channel, ...args)) as { ok: true; value: T } | { ok: false; error: string }
  if (!r.ok) throw new Error(r.error)
  return r.value
}

function on(channel: string) {
  return (cb: (payload: unknown) => void) => {
    const fn = (_e: unknown, payload: unknown) => cb(payload)
    ipcRenderer.on(channel, fn)
    return () => {
      ipcRenderer.removeListener(channel, fn)
    }
  }
}

const api = {
  invoke,
  platform: process.platform,
  onSnapshot: on('km:snapshot'),
  onSettings: on('km:settings'),
  onAsr: on('km:asr'),
  onCapture: on('km:capture'),
  onSystemAudio: on('km:system-audio'),
  onScroll: on('km:scroll'),
  onPickerInit: on('km:picker-init'),
  onDrill: on('km:drill'),
  onLicense: on('km:license'),
  sendAudio: (m: unknown) => ipcRenderer.send('km:audio', m),
  sendAudioCut: (id: number, cut: boolean) => ipcRenderer.send('km:audio-cut', id, cut),
  sendLevel: (m: unknown) => ipcRenderer.send('km:level', m),
  sendAudioStatus: (m: unknown) => ipcRenderer.send('km:audio-status', m),
  /** Files dropped on the window: their paths come from the File objects of the drop, never from the page. */
  importDropped: (profileId: string, files: File[]) =>
    call('km:knowledge:importDropped', profileId, Array.from(files, (f) => webUtils.getPathForFile(f)).filter((p) => !!p))
}

export type KmBridge = typeof api

contextBridge.exposeInMainWorld('km', api)

// CSP stops renderer requests before webRequest sees them, so I report them to keep the network log complete.
document.addEventListener('securitypolicyviolation', (e) => ipcRenderer.send('km:csp', { url: e.blockedURI, directive: e.effectiveDirective }))
