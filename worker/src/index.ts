// Contact form backend: validates the message, checks Turnstile, rate limits by IP,
// then posts to a Slack incoming webhook. No database; Slack is the inbox.

export interface Env {
  SLACK_WEBHOOK: string
  TURNSTILE_SECRET: string
  ALLOWED_ORIGINS: string
  RATE_LIMIT: KVNamespace
}

// keep in step with src/lib/contactApi.ts in the site
const LIMITS = { nameMax: 80, emailMax: 200, messageMin: 10, messageMax: 2000 }
const RATE = { max: 10, windowSeconds: 3600 }
// overall cap per UTC day, so a flood from many IPs cannot fill the Slack channel
const DAILY_MAX = 30
const MAX_BODY_BYTES = 10_000
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface Fields {
  name: string
  email: string
  message: string
}

type Verdict = { ok: true; fields: Fields; token: string; bot: boolean } | { ok: false }

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get('Origin') ?? ''
    const allowed = env.ALLOWED_ORIGINS.split(',').map((s) => s.trim())
    if (!allowed.includes(origin)) return json({ error: 'forbidden' }, 403)
    const cors = corsHeaders(origin)

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    if (request.method !== 'POST') return json({ error: 'method' }, 405, cors)

    const raw = await request.text()
    if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) return json({ error: 'too_large' }, 413, cors)

    const verdict = parse(raw)
    if (!verdict.ok) return json({ error: 'invalid' }, 400, cors)
    // bots that fill the hidden field are told it worked, and nothing is sent
    if (verdict.bot) return json({ ok: true }, 200, cors)

    const day = await checkDaily(env.RATE_LIMIT)
    if (!day.allowed) return json({ error: 'daily_cap' }, 429, { ...cors, 'Retry-After': String(day.retryAfter) })

    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown'
    const limit = await checkRate(env.RATE_LIMIT, ip)
    if (!limit.allowed) return json({ error: 'rate_limited' }, 429, { ...cors, 'Retry-After': String(limit.retryAfter) })

    if (!(await verifyTurnstile(env.TURNSTILE_SECRET, verdict.token, ip))) return json({ error: 'captcha' }, 400, cors)

    const sent = await postToSlack(env.SLACK_WEBHOOK, verdict.fields)
    if (!sent) return json({ error: 'upstream' }, 502, cors)
    // only delivered messages use up the visitor's quota
    await Promise.all([limit.record(), day.record()])
    return json({ ok: true }, 200, cors)
  },
} satisfies ExportedHandler<Env>

function corsHeaders(origin: string): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
}

function json(body: unknown, status: number, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers },
  })
}

// drop control characters except newline and tab
const clean = (s: string) =>
  [...s]
    .filter((ch) => {
      const c = ch.charCodeAt(0)
      return c === 9 || c === 10 || (c >= 32 && c !== 127)
    })
    .join('')
    .trim()

function parse(raw: string): Verdict {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return { ok: false }
  }
  if (typeof data !== 'object' || data === null) return { ok: false }
  const d = data as Record<string, unknown>
  const str = (k: string) => (typeof d[k] === 'string' ? (d[k] as string) : null)

  const website = str('website')
  const token = str('token')
  const rawName = str('name')
  const rawEmail = str('email')
  const rawMessage = str('message')
  if (rawName === null || rawEmail === null || rawMessage === null) return { ok: false }

  const fields: Fields = { name: clean(rawName), email: clean(rawEmail), message: clean(rawMessage) }
  if (!fields.name || fields.name.length > LIMITS.nameMax) return { ok: false }
  if (!EMAIL_RE.test(fields.email) || fields.email.length > LIMITS.emailMax) return { ok: false }
  if (fields.message.length < LIMITS.messageMin || fields.message.length > LIMITS.messageMax) return { ok: false }

  if (website) return { ok: true, fields, token: '', bot: true }
  if (!token) return { ok: false }
  return { ok: true, fields, token, bot: false }
}

/** Fixed window per IP, stored in KV (value: count, expiry kept from the first message). */
async function checkRate(kv: KVNamespace, ip: string) {
  const key = `rl:${ip}`
  const now = Math.floor(Date.now() / 1000)
  const stored = await kv.get<{ n: number; exp: number }>(key, 'json')
  const live = stored && stored.exp > now ? stored : null
  const n = live?.n ?? 0
  const exp = live?.exp ?? now + RATE.windowSeconds
  return {
    allowed: n < RATE.max,
    retryAfter: Math.max(exp - now, 1),
    record: () => kv.put(key, JSON.stringify({ n: n + 1, exp }), { expiration: exp }),
  }
}

/** Total messages per UTC day, stored in KV; the key expires on its own. */
async function checkDaily(kv: KVNamespace) {
  const now = new Date()
  const key = `day:${now.toISOString().slice(0, 10)}`
  const n = Number((await kv.get(key)) ?? 0)
  const endOfDay = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1) / 1000
  return {
    allowed: n < DAILY_MAX,
    retryAfter: Math.max(Math.ceil(endOfDay - now.getTime() / 1000), 1),
    // KV needs a TTL of at least 60 seconds; keep the key a little past midnight
    record: () => kv.put(key, String(n + 1), { expirationTtl: 172800 }),
  }
}

async function verifyTurnstile(secret: string, token: string, ip: string): Promise<boolean> {
  try {
    const body = new FormData()
    body.set('secret', secret)
    body.set('response', token)
    if (ip !== 'unknown') body.set('remoteip', ip)
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body })
    // siteverify answers 4xx with error codes in the body too, so read it either way
    const result = (await res.json().catch(() => ({}))) as { success?: boolean; 'error-codes'?: string[] }
    if (result.success !== true) {
      console.error('turnstile rejected the token:', res.status, (result['error-codes'] ?? []).join(', '))
    }
    return result.success === true
  } catch (err) {
    console.error('turnstile verify failed:', err instanceof Error ? err.message : String(err))
    return false
  }
}

// Slack treats & < > as markup; escaping stops visitors from pinging @channel or adding links
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

async function postToSlack(webhook: string, f: Fields): Promise<boolean> {
  // a Slack section holds 3000 characters and escaping can expand text 5x, so send the message in chunks
  const chunks = f.message.match(/[\s\S]{1,500}/g) ?? []
  const quote = (s: string) =>
    esc(s)
      .split('\n')
      .map((l) => `> ${l}`)
      .join('\n')
  const payload = {
    text: `New message from ${esc(f.name)} (${esc(f.email)})`,
    blocks: [
      { type: 'header', text: { type: 'plain_text', text: 'New portfolio message', emoji: false } },
      {
        type: 'section',
        fields: [
          { type: 'mrkdwn', text: `*Name*\n${esc(f.name)}` },
          { type: 'mrkdwn', text: `*Email*\n${esc(f.email)}` },
        ],
      },
      ...chunks.map((c) => ({ type: 'section', text: { type: 'mrkdwn', text: quote(c) } })),
      { type: 'context', elements: [{ type: 'mrkdwn', text: `Sent ${new Date().toISOString()} via tunahanakargul.site` }] },
    ],
  }
  try {
    const res = await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) console.error('slack webhook responded', res.status)
    return res.ok
  } catch (err) {
    // never log err.message here: for a bad URL it echoes the webhook secret
    console.error('slack webhook failed:', err instanceof Error ? err.name : 'unknown error')
    return false
  }
}
