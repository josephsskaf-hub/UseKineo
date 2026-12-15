// Anonymous editor handoff and welcome mail, with no customer data or network.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let user = null
const outbox = []
const load = createOfflineLoader({
  env: { RESEND_API_KEY: 'offline-fixture' },
  mocks: {
    'next/server': { NextResponse: { json: (body, response) => ({ body, status: response?.status ?? 200 }) } },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user } }) } }) },
  },
  globals: {
    fetch: async (url, init) => {
      assert.equal(url, 'https://api.resend.com/emails')
      outbox.push(JSON.parse(init.body))
      return { ok: true, json: async () => ({ id: 'test' }) }
    },
  },
})
const { editorReturn } = load('lib/auth/editorReturn.ts')
const { buildCreationOAuthFailureHandoff: cancel } = load('lib/growth/creationOAuthFailureHandoff.ts')
const recovery = load('lib/growth/creationPasswordRecoveryHandoff.ts')
const id = '80808080-0000-4000-8888-555555550001'
const origin = 'https://example.invalid'
for (const kind of ['cartoon', 'film']) {
  const draft = '/create/' + kind + '?draft=' + id
  const src = draft + '&volta=1&auto=1&prompt=private&token=secret'
  const cleaned = draft + '&resume=1'
  assert.equal(editorReturn(cleaned).href, cleaned)
  assert.equal(editorReturn(src).href, cleaned)
  const fail = cancel(src)
  const login = new URL(fail.loginPath, origin)
  assert.equal(login.pathname, '/login')
  assert.equal(login.searchParams.get('error'), 'oauth_failed')
  assert.equal(login.searchParams.get('redirect'), cleaned)
  assert(!JSON.stringify(fail.telemetry).includes(id))
  let context = recovery.readCreationPasswordRecoveryContext(src)
  for (const step of ['/forgot-password','/reset-password','/login']) {
    const url = new URL(recovery.buildCreationPasswordRecoveryHref(step, context), origin)
    assert.equal(url.pathname, step)
    assert.equal(url.origin, origin)
    assert(!/private|secret|auto=/.test(decodeURIComponent(url.search)))
    context = recovery.readCreationPasswordRecoveryFromSearch(url.search)
    assert.equal(context.destination, cleaned)
  }
  for (const invalid of [draft, cleaned + '&resume=1', draft + '&volta=1&resume=1', draft + '&volta=1&draft=' + id, origin + src,
    '//' + src, src + '#unexpected', src.replace(id, 'invalid'), src.replace(kind, 'private')]) {
    assert.equal(editorReturn(invalid), null)
  }
}
const { POST } = load('app/api/send-welcome/route.ts')
const { welcomeCopy } = load('lib/auth/welcomeCopy.ts')
const { accountWords, accountError } = load('lib/auth/accountWords.ts')
const { TRIAL_CREDITS_SHOWN, TRIAL_FREE_FILM_SECONDS } = load('lib/freeTierOffer.ts')
const email = 'fixture@example.invalid'
const send = (language, activationPath = '/create/cartoon?draft=' + id + '&prompt=private') =>
  POST({ json: async () => ({ email, name: '<img src="injection">', language, activationPath }) })
assert.equal((await send('pt')).status, 401)
user = {email:'different@example.invalid'}
assert.equal((await send('pt')).status, 403)
assert.equal(outbox.length, 0)
user = {email, user_metadata:{ui_language:'de'}}
const subjects = new Set()
for (const lang of ['en','pt','es','de','fr','it']) {
  const copy = accountWords(lang)
  assert.equal(accountError('Invalid login credentials', copy), copy('invalid'))
  assert.equal((await send(lang)).body.sent, true)
  const mail = outbox.at(-1)
  subjects.add(mail.subject)
  assert.deepEqual(mail.to, [email])
  assert.equal(mail.subject, welcomeCopy(lang).say('subject'))
  assert(mail.html.includes('<html lang="' + lang + '">'))
  for (const part of [mail.html, mail.text]) {
    assert(part.includes(welcomeCopy(lang).say('intro')))
    assert(part.includes('https://www.usekineo.com/create/cartoon'))
    assert(part.includes(String(TRIAL_CREDITS_SHOWN)))
    assert(part.includes(String(TRIAL_FREE_FILM_SECONDS)))
    assert(!part.includes(id) && !/injection|private|draft=/.test(part))
  }
}
assert.equal(subjects.size, 6)
await send(undefined, 'https://example.invalid/other')
assert(outbox.at(-1).html.includes('<html lang="de">'))
assert(!outbox.at(-1).text.includes('example.invalid'))
await send('invalid')
assert(outbox.at(-1).html.includes('<html lang="en">'))
console.log('OK · Film, Cartoon, cancel, reset, six welcome languages, no external mail')
