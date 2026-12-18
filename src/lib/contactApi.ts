export const LIMITS = { nameMax: 80, emailMax: 200, messageMin: 10, messageMax: 2000 }

export interface ContactPayload {
  name: string
  email: string
  message: string
  /** honeypot: real visitors never fill this in */
  website: string
  /** Cloudflare Turnstile token */
  token: string
}

export type FieldError = 'required' | 'email' | 'short' | 'long'
export type Errors = Partial<Record<'name' | 'email' | 'message', FieldError>>

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validate(v: Pick<ContactPayload, 'name' | 'email' | 'message'>): Errors {
  const errors: Errors = {}
  const name = v.name.trim()
  const email = v.email.trim()
  const message = v.message.trim()
  if (!name) errors.name = 'required'
  else if (name.length > LIMITS.nameMax) errors.name = 'long'
  if (!email) errors.email = 'required'
  else if (!EMAIL_RE.test(email) || email.length > LIMITS.emailMax) errors.email = 'email'
  if (!message) errors.message = 'required'
  else if (message.length < LIMITS.messageMin) errors.message = 'short'
  else if (message.length > LIMITS.messageMax) errors.message = 'long'
  return errors
}

const API_URL = import.meta.env.VITE_CONTACT_API as string | undefined

/** Resolves when the message was accepted, throws otherwise. */
export async function sendMessage(payload: ContactPayload): Promise<void> {
  if (!API_URL) {
    if (import.meta.env.DEV) {
      // dev-only mock so every form state can be tried before the Worker exists;
      // a message containing "fail" shows the error state
      await new Promise((r) => setTimeout(r, 900))
      if (/fail/i.test(payload.message)) throw new Error('mock failure')
      return
    }
    throw new Error('Contact API is not configured')
  }
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw new Error(`Contact API responded ${res.status}`)
}
