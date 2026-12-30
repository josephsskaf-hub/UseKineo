import assert from 'node:assert/strict'
import { writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { loader } from '../docs/recreate-0911/test-recreate.cjs'

const origin = 'https://kineo.example'
const token = 'fixture-chatgpt-0612'
const go = `/go/${token}`
const click = `/api/gpt/handoff/go?token=${token}`
const script = 'En el muelle de Cádiz, Inés levanta una llave azul.\n\nEl farero abre la puerta: «La marea está subiendo». Inés cuenta tres campanadas y corre por las tablas mojadas. En la lancha, alguien levanta un pañuelo rojo. Ella responde con la linterna, baja la escalera de piedra y recoge la cuerda antes de que el oleaje la arrastre.'
const { isLikelyBot } = loader()('lib/requestIdentity')

function fixture({ channel = 'chatgpt_plugin', signedIn = false, bot = false, priorSession = false, expired = false, requestHeaders = {} } = {}) {
  const row = { token, channel, script, topic: 'La llave azul', language: 'es', engine_hint: 'h3', duration_sec: 35, aspect: '16:9', words: 57, fit: 'ok' }
  const mutations = []
  const events = []
  const headers = new Headers({ 'user-agent': bot ? 'Googlebot' : 'Mozilla/5.0 (fixture)', ...requestHeaders })
  const load = loader({
    'next/headers': { cookies: () => ({ get: () => undefined, getAll: () => priorSession ? [{ name: 'sb-fixture-auth-token' }] : [] }), headers: () => headers },
    'next/navigation': { notFound: () => { throw Error('not found') }, redirect: location => { throw Object.assign(new Error('redirect'), { location }) } },
    'next/server': { NextResponse: Response },
    'next/link': { __esModule: true, default: props => createElement('a', props) },
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: signedIn ? { id: 'fixture-account' } : null } }) } }) },
    '@/lib/gptHandoffStore': {
      findHandoff: async value => value === token ? { status: 'ok', row, expired } : { status: 'missing' },
      isLikelyBot,
      markHandoffClicked: async () => { mutations.push('clicked') },
      markHandoffViewed: async () => { mutations.push('viewed') },
    },
    '@/lib/serverEvents': { writeServerEvent: async event => { events.push(event); mutations.push(event.name) } },
    '@/components/PostFilmCreatorOffer': { __esModule: true, default: () => null },
  })
  const page = load('app/go/[token]/page').default
  const { GET } = load('app/api/gpt/handoff/go/route')
  return {
    mutations,
    events,
    render: async () => renderToStaticMarkup(await page({ params: { token } })),
    async redirect(path) {
      const response = await GET({ nextUrl: new URL(path, origin), headers })
      assert.equal(response.status, 302)
      return new URL(response.headers.get('location'))
    },
  }
}

const flag = 'KINEO_CHATGPT_HANDOFF_SIGNUP_ENABLED'
const measurementFlag = 'KINEO_CHATGPT_HANDOFF_SIGNUP_EVENTS_ENABLED'
const measurement = 'gpt_landing_signup_selected'
const initialFlag = process.env[flag]
const initialMeasurementFlag = process.env[measurementFlag]
try {
  delete process.env[flag]
  delete process.env[measurementFlag]
  const previous = fixture()
  const before = await previous.render()
  assert.match(before, /Open the editor/)
  assert.doesNotMatch(before, /Create a Kineo account/)
  assert.equal((await previous.redirect(`${click}&account=signup`)).pathname, '/login')

  process.env[flag] = 'true'
  const anonymous = fixture({ priorSession: true })
  const after = await anonymous.render()
  assert.equal(after, before, 'legacy signup flag cannot put a wall in front of Film')
  assert.ok(after.includes(script) && after.includes(`action="${click}"`))
  assert.doesNotMatch(after, /Sign in|Create a Kineo account|\/signup|\/login|pricing|payment|credits/i)

  for (const [path, auth] of [[`${click}&account=signup`, '/signup'], [click, '/login'], [`${click}&account=other`, '/login']]) {
    const target = await anonymous.redirect(path)
    assert.equal(target.origin, origin)
    assert.equal(target.pathname, auth)
    assert.equal(target.searchParams.get('redirect'), go)
    assert.equal(target.searchParams.get('source'), 'chatgpt_plugin')
  }

  const returned = fixture({ signedIn: true })
  assert.ok((await returned.render()).includes(script))
  const destination = await returned.redirect(`${click}&account=signup`)
  assert.equal(destination.pathname, '/studio')
  for (const [key, value] of Object.entries({ prompt: script, language: 'es', duration: '35', aspect: '16:9', engine: 'h3', script_mode: 'verbatim' })) {
    assert.equal(destination.searchParams.get(key), value, key)
  }
  assert.ok(!returned.mutations.includes('gpt_landing_auto_forwarded'), 'SSR alone never counts the navigation')

  const bot = fixture({ bot: true })
  assert.doesNotMatch(await bot.render(), /Create a Kineo account/)
  assert.equal((await bot.redirect(`${click}&account=signup`)).pathname, '/login')
  assert.ok(!bot.mutations.includes('clicked'))

  const anotherChannel = fixture({ channel: 'claude_connector', priorSession: true })
  assert.match(await anotherChannel.render(), /Open the editor/)
  assert.equal((await anotherChannel.redirect(`${click}&account=signup`)).pathname, '/login')
  const expired = fixture({ expired: true })
  assert.doesNotMatch(await expired.render(), /Create a Kineo account/)
  assert.equal((await expired.redirect(`${click}&account=signup`)).pathname, go)

  assert.ok(!anonymous.mutations.includes(measurement), 'measurement flag defaults to off')
  process.env[measurementFlag] = 'true'
  const withActivation = fixture({ requestHeaders: { 'sec-fetch-user': '?1' } })
  assert.equal((await withActivation.redirect(`${click}&account=signup`)).pathname, '/signup')
  assert.deepEqual(withActivation.mutations, ['clicked', 'gpt_landing_clicked', measurement])
  assert.deepEqual(withActivation.events.at(-1).metadata, { token, channel: 'chatgpt_plugin', browser_user_activation: 'reported' })

  const withoutActivation = fixture()
  await withoutActivation.redirect(`${click}&account=signup`)
  assert.equal(withoutActivation.events.at(-1).metadata.browser_user_activation, 'unknown')
  for (const requestHeaders of [{ 'sec-purpose': 'prefetch;prerender' }, { purpose: 'prefetch' }]) {
    const prefetched = fixture({ requestHeaders })
    assert.equal((await prefetched.redirect(`${click}&account=signup`)).pathname, '/login')
    assert.deepEqual(prefetched.mutations, ['gpt_landing_clicked'])
    assert.equal(prefetched.events[0].metadata.bot, true)
  }
  for (const [context, path] of [[{}, click], [{ signedIn: true }, `${click}&account=signup`], [{ bot: true }, `${click}&account=signup`], [{ channel: 'claude_connector' }, `${click}&account=signup`]]) {
    const excluded = fixture(context)
    await excluded.redirect(path)
    assert.ok(!excluded.mutations.includes(measurement))
  }
  delete process.env[flag]
  const doorDisabled = fixture()
  assert.equal((await doorDisabled.redirect(`${click}&account=signup`)).pathname, '/login')
  assert.ok(!doorDisabled.mutations.includes(measurement))

  const output = process.env.KINEO_PLUGIN_SIGNUP_PROOF_DIR
  if (output) {
    mkdirSync(output, { recursive: true })
    const document = (markup, theme) => `<!doctype html><html lang="en" data-theme="${theme}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}body{margin:0}</style>${markup}</html>`
    for (const theme of ['light', 'dark']) {
      writeFileSync(join(output, `antes-${theme}.html`), document(before, theme))
      writeFileSync(join(output, `depois-${theme}.html`), document(after, theme))
    }
  }
  console.log('PASS: signup door and Studio input; separate intent event gated by both flags, excluding prefetch, auto-forward, bots, and other channels')
} finally {
  if (initialFlag === undefined) delete process.env[flag]
  else process.env[flag] = initialFlag
  if (initialMeasurementFlag === undefined) delete process.env[measurementFlag]
  else process.env[measurementFlag] = initialMeasurementFlag
}
