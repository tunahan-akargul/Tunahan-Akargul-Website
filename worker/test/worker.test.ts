import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import worker, { type Env } from '../src/index.ts'

const ORIGIN = 'https://tunahanakargul.site'

class FakeKV {
  store = new Map<string, string>()
  async get(key: string) {
    const v = this.store.get(key)
    return v ? JSON.parse(v) : null
  }
  async put(key: string, value: string) {
    this.store.set(key, value)
  }
}

let kv: FakeKV
let calls: { url: string; body: unknown }[]
let turnstileOk: boolean
let slackOk: boolean

const realFetch = globalThis.fetch
globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
  const u = String(url)
  const body = init?.body instanceof FormData ? Object.fromEntries(init.body) : init?.body ? JSON.parse(String(init.body)) : null
  calls.push({ url: u, body })
  if (u.includes('turnstile')) return new Response(JSON.stringify({ success: turnstileOk }))
  if (u.includes('hooks.slack.com')) return new Response(slackOk ? 'ok' : 'no', { status: slackOk ? 200 : 500 })
  return realFetch(url, init)
}) as typeof fetch

const env = () =>
  ({
    SLACK_WEBHOOK: 'https://hooks.slack.com/services/T/B/X',
    TURNSTILE_SECRET: 'secret',
    ALLOWED_ORIGINS: `${ORIGIN},https://www.tunahanakargul.site,http://localhost:5173`,
    RATE_LIMIT: kv,
  }) as unknown as Env

const good = { name: 'Ada', email: 'ada@example.com', message: 'Hello, I would like to talk.', website: '', token: 'tok' }

function post(body: unknown, headers: Record<string, string> = {}) {
  return worker.fetch(
    new Request('https://api.test/', {
      method: 'POST',
      headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.2.3.4', ...headers },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
    env(),
  )
}
const slackCalls = () => calls.filter((c) => c.url.includes('slack'))

beforeEach(() => {
  kv = new FakeKV()
  calls = []
  turnstileOk = true
  slackOk = true
})

describe('origin and method', () => {
  it('answers the preflight for an allowed origin', async () => {
    const res = await worker.fetch(new Request('https://api.test/', { method: 'OPTIONS', headers: { Origin: ORIGIN } }), env())
    assert.equal(res.status, 204)
    assert.equal(res.headers.get('Access-Control-Allow-Origin'), ORIGIN)
  })
  it('rejects other origins', async () => {
    assert.equal((await post(good, { Origin: 'https://evil.example' })).status, 403)
  })
  it('rejects a missing origin', async () => {
    const res = await worker.fetch(new Request('https://api.test/', { method: 'POST', body: JSON.stringify(good) }), env())
    assert.equal(res.status, 403)
  })
  it('rejects GET', async () => {
    const res = await worker.fetch(new Request('https://api.test/', { headers: { Origin: ORIGIN } }), env())
    assert.equal(res.status, 405)
  })
})

describe('validation', () => {
  it('rejects bad JSON', async () => assert.equal((await post('{nope')).status, 400))
  it('rejects non-string fields', async () => assert.equal((await post({ ...good, name: 5 })).status, 400))
  it('rejects an empty name', async () => assert.equal((await post({ ...good, name: '  ' })).status, 400))
  it('rejects a bad email', async () => assert.equal((await post({ ...good, email: 'nope' })).status, 400))
  it('rejects a short message', async () => assert.equal((await post({ ...good, message: 'hi' })).status, 400))
  it('rejects a long message', async () => assert.equal((await post({ ...good, message: 'a'.repeat(2001) })).status, 400))
  it('rejects a missing token', async () => assert.equal((await post({ ...good, token: '' })).status, 400))
  it('rejects an oversized body', async () => assert.equal((await post({ ...good, message: 'a'.repeat(20000) })).status, 413))
  it('sends nothing on invalid input', async () => {
    await post({ ...good, email: 'nope' })
    assert.equal(calls.length, 0)
  })
})

describe('delivery', () => {
  it('posts a valid message to Slack', async () => {
    const res = await post(good)
    assert.equal(res.status, 200)
    assert.equal(slackCalls().length, 1)
    assert.match(JSON.stringify(slackCalls()[0].body), /ada@example\.com/)
  })
  it('allows the www origin', async () => {
    assert.equal((await post(good, { Origin: 'https://www.tunahanakargul.site' })).status, 200)
  })
  it('escapes Slack markup so visitors cannot ping the channel', async () => {
    await post({ ...good, name: '<!channel>', message: 'see <https://evil.example|click> & more text' })
    const sent = JSON.stringify(slackCalls()[0].body)
    assert.ok(!sent.includes('<!channel>'))
    assert.ok(!sent.includes('<https://evil'))
    assert.ok(sent.includes('&lt;!channel&gt;'))
  })
  it('splits long messages so no Slack block is too big', async () => {
    await post({ ...good, message: '&'.repeat(2000) })
    const blocks = (slackCalls()[0].body as { blocks: { text?: { text: string } }[] }).blocks
    for (const b of blocks) assert.ok((b.text?.text.length ?? 0) <= 3000)
  })
  it('returns 502 when Slack fails', async () => {
    slackOk = false
    assert.equal((await post(good)).status, 502)
  })
  it('does not use up the visitor quota when Slack fails', async () => {
    slackOk = false
    await post(good)
    assert.equal(kv.store.size, 0)
  })
})

describe('spam protection', () => {
  it('fakes success for the honeypot and sends nothing', async () => {
    const res = await post({ ...good, website: 'http://spam.example' })
    assert.equal(res.status, 200)
    assert.equal(calls.length, 0)
  })
  it('rejects a failed Turnstile check', async () => {
    turnstileOk = false
    const res = await post(good)
    assert.equal(res.status, 400)
    assert.equal(slackCalls().length, 0)
  })
  it('allows 10 messages an hour per IP, then 429', async () => {
    for (let i = 0; i < 10; i++) assert.equal((await post(good)).status, 200)
    const res = await post(good)
    assert.equal(res.status, 429)
    assert.ok(Number(res.headers.get('Retry-After')) > 0)
    assert.equal(slackCalls().length, 10)
  })
  it('stops everyone after 30 messages in a day, even from different IPs', async () => {
    for (let i = 0; i < 30; i++) assert.equal((await post(good, { 'CF-Connecting-IP': `10.0.0.${i}` })).status, 200)
    const res = await post(good, { 'CF-Connecting-IP': '10.9.9.9' })
    assert.equal(res.status, 429)
    assert.deepEqual(await res.json(), { error: 'daily_cap' })
    assert.equal(slackCalls().length, 30)
  })
  it('does not count a failed Slack call toward the daily cap', async () => {
    slackOk = false
    await post(good)
    assert.ok(![...kv.store.keys()].some((k) => k.startsWith('day:')))
  })
  it('tracks each IP separately', async () => {
    for (let i = 0; i < 10; i++) await post(good)
    assert.equal((await post(good, { 'CF-Connecting-IP': '9.9.9.9' })).status, 200)
  })
})
