// Cloudflare Turnstile, loaded on demand. The default key is Cloudflare's public
// "always passes, invisible" test key; the real site key is set at build time.
const SITE_KEY = (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined) || '1x00000000000000000000BB'
const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

interface TurnstileApi {
  render(el: HTMLElement, opts: Record<string, unknown>): string
  execute(id: string): void
  reset(id: string): void
  remove(id: string): void
}
declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

let loading: Promise<TurnstileApi> | undefined

function load(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  loading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = SRC
    s.async = true
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('Turnstile missing')))
    s.onerror = () => {
      loading = undefined
      reject(new Error('Turnstile failed to load'))
    }
    document.head.appendChild(s)
  })
  return loading
}

export interface TurnstileHandle {
  /** Runs the (invisible) check and resolves with a one-time token. */
  getToken(): Promise<string>
  destroy(): void
}

export async function mountTurnstile(el: HTMLElement): Promise<TurnstileHandle> {
  const api = await load()
  let pending: { resolve: (t: string) => void; reject: (e: Error) => void } | undefined
  const id = api.render(el, {
    sitekey: SITE_KEY,
    execution: 'execute',
    appearance: 'interaction-only',
    callback: (token: string) => pending?.resolve(token),
    'error-callback': () => pending?.reject(new Error('Turnstile error')),
    'timeout-callback': () => pending?.reject(new Error('Turnstile timeout')),
  })
  return {
    getToken() {
      return new Promise<string>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Turnstile timeout')), 20000)
        pending = {
          resolve: (t) => (clearTimeout(timer), resolve(t)),
          reject: (e) => (clearTimeout(timer), reject(e)),
        }
        api.reset(id)
        api.execute(id)
      })
    },
    destroy: () => api.remove(id),
  }
}
