// Rotas e telas reais com dependências locais. Sem rede, conta ou produção.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { abrir } from './test-support/tela-viva-2312.mjs'
const require = createRequire(import.meta.url)
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const { createElement } = require('react')

// Watch → sessão expirada → modal, inclusive se a sessão voltou antes de a home montar.
for (const signedIn of [false, true]) {
  const aba = abrir({ comoNoNavegador: true })
  const load = loader({
    react: aba.m('react'), 'react-dom': aba.m('react-dom'), 'next/dynamic': () => () => null,
    '@/lib/analytics': aba.m('@/lib/analytics'),
    '@/components/auth/useGuestReturn': { useAccountCopy: () => ({ words: s => s }) },
    '@/components/auth/janela': { useJanela() {} },
    '@/components/auth/AuthSurfaceContext': { AuthSurfaceProvider: () => null },
  })
  const { default: Modal } = load('components/auth/HomeAuthModal')
  for (const path of ['/history', '/library']) {
    let target
    window.location = { pathname: '/', search: '?auth=login&v=film-7&redirect=' + path + '&utm_source=nav', hash: '',
      replace: href => { target = href } }
    document.getElementById = () => null
    window.history.replaceState = (_, __, href) => {
      const query = new URL(href, 'https://example.test').searchParams
      assert.equal(query.get('utm_source'), 'nav')
      assert.equal(query.has('v'), false)
      target = query.get('redirect')
    }
    await aba.montar(createElement(Modal, { signedIn }))
    assert.equal(target, path + '?v=film-7')
    await aba.desmontar()
  }
  const { authModalSearch } = load('lib/authModal')
  for (const [path, film] of [['/account', 'film-7'], ['/library', 'x&next=y'], ['/library?v=one', 'two']]) {
    const query = new URLSearchParams({ auth: 'login', redirect: path, v: film })
    assert.equal(new URLSearchParams(authModalSearch('login', query.toString())).get('redirect'), path)
  }
}
console.log('OK Watch')

// Review in Studio usa exatamente a versão que ficou na tela durante o envio.
{
  const aba = abrir({ comoNoNavegador: true })
  let show, reply, body
  window.addEventListener = (name, fn) => { if (name === 'pageshow') show = fn }
  globalThis.fetch = (_, init) => new Promise(resolve => {
    body = JSON.parse(init.body)
    reply = (ok) => resolve({ ok, json: async () => ok ? { url: '/go/example' } : { error: 'Retry' } })
  })
  await aba.montar(createElement(aba.m('app/chatgpt/ChatgptPastePanel').default, {
    durations: [15, 35], defaultDuration: 35, trialDuration: 15, scriptMaxChars: 5000,
    assistants: [{ id: 'demo', label: 'Demo' }], prompt: 'Example', cardStyle: {},
  }))
  const named = name => props => props.name === name
  const field = name => aba.um(named(name), name).props
  const send = () => aba.um((_, tag) => tag === 'form').props.onSubmit({ preventDefault() {} })
  const locked = expected => {
    for (const name of ['script', 'durationSec', 'assistant']) assert.equal(!!field(name).disabled, expected, name)
    for (const button of aba.achar((props, tag) => tag === 'button' && props.disabled !== undefined)) assert.equal(button.props.disabled, expected)
  }
  await aba.escrever(named('script'), 'A paper ship sails.')
  await aba.escrever(named('assistant'), 'demo')
  for (const ok of [false, true]) {
    locked(false)
    const pending = send()
    await aba.assentar()
    locked(true)
    assert.deepEqual(body, { script: field('script').value, durationSec: 35, assistant: 'demo' })
    reply(ok)
    await pending
    await aba.assentar()
    locked(ok)
    if (!ok) await aba.escrever(named('script'), 'A paper ship returns.')
  }
  assert.equal(window.location.href, '/go/example')
  show({ persisted: true })
  await aba.assentar()
  locked(false)
  assert.equal(field('script').value, 'A paper ship returns.')
  await aba.desmontar()
}
console.log('OK Review in Studio')

// O roteiro que a pessoa leu chega até a última palavra ao editor público.
{
  const load = loader({ '@/lib/analytics': {} })
  const { buildFreeScriptSignupHref } = load('lib/growth/freeScriptSignupHandoff')
  const { publicCreateCtaHref } = load('lib/create/entry')
  const { filmEntry } = load('lib/create/publicEditor')
  const parts = ['A lighthouse.', 'A wave. '.repeat(40) + 'The end.', 'Wind.', 'Mist.', 'A gull.', 'A ship & its crew.']
  const lines = parts.map((text, i) => ({ label: i ? '' : 'HOOK', text }))
  const signup = buildFreeScriptSignupHref(lines, { source: 'seo', medium: 'organic', campaign: 'example' })
  const url = new URL(publicCreateCtaHref(signup), 'https://example.test')
  const film = filmEntry(Object.fromEntries(url.searchParams), true, false)
  assert.equal(url.pathname, '/create/film')
  assert.equal(film.verbatim, true)
  assert.equal(film.text, 'HOOK: ' + parts.join('\n'))
  assert.equal(url.searchParams.has('autoanalyze'), false)
}
console.log('OK Free script')

// A indisponibilidade da identidade não deve tirar a pessoa do editor público.
for (const tool of [false, true]) {
  const route = 'app/api/citations/' + (tool ? 'tool' : 'film') + '-entry/route'
  const query = new URLSearchParams({ prompt: 'A paper ship & a bell.', script_mode: 'verbatim',
    ...(tool ? { slug: 'portuguese-story-shorts' } : { intent_campaign: 'starter_shorts_pay', create_intent: 'fast', look: 'animated3d' }) })
  for (const release of ['public', 'internal', 'off']) {
    let reads = 0
    const load = loader({
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => { reads++; throw Error('offline') } } }) },
      '@/lib/growth/citationFilmRelease': { CITATION_FILM_RELEASE: release },
      '@/lib/growth/citationPagesRelease': { CITATION_TOOLS_RELEASE: release },
    })
    const result = await load(route).GET(new Request('https://example.test/?' + query))
    assert.equal(result.status, { public: 303, internal: 503, off: 404 }[release])
    assert.equal(reads, release === 'internal' ? 1 : 0)
    if (release !== 'public') continue
    assert.match(result.headers.get('cache-control'), /no-store/)
    const url = new URL(result.headers.get('location'))
    assert.equal(url.pathname, '/create/film')
    assert.equal(url.searchParams.get('ideia'), query.get('prompt'))
    assert.equal(url.searchParams.get('script_mode'), 'verbatim')
    assert.equal(url.searchParams.has('create_intent'), false)
    if (tool) assert.equal(url.searchParams.get('language'), 'pt')
    else assert.equal(url.searchParams.get('look'), 'animated3d')
    query.set('script_mode', 'invalid')
    assert.equal((await load(route).GET(new Request('https://example.test/?' + query))).status, 400)
    query.set('script_mode', 'verbatim')
  }
}
console.log('OK Citation buttons')

// Abrir a prévia em outra aba ou interromper a navegação não descarta o roteiro.
{
  const aba = abrir({ comoNoNavegador: true })
  const load = loader({
    react: aba.m('react'),
    'next/link': ({ children, ...props }) => createElement('a', props, children),
    '@/components/InterfaceLanguage': { useInterfaceLanguage: () => 'en' },
  })
  const Banner = load('components/ScenePreviewResumeBanner').default
  const drafts = load('lib/retomadaDaPrevia')
  const saved = { ownerId: 'demo', t: Date.now(), idea: 'A ship', script: 'A ship crosses the sea.', language: 'en' }
  drafts.savePreviewDraft(saved)
  const mount = () => aba.montar(createElement(Banner, { ownerId: saved.ownerId }))
  const resume = () => aba.um((_, tag) => tag === 'a', 'resume').props
  await mount()
  const original = resume().href
  resume().onClick?.({ ctrlKey: true })
  await aba.desmontar()
  assert.deepEqual(drafts.selectedPreviewDraft(saved.ownerId), saved)
  assert.equal(drafts.selectedPreviewDraft('other'), null)
  await mount()
  assert.equal(resume().href, original)
  assert.equal(new URL(original, 'https://example.test').searchParams.get('prompt'), saved.script)
  await aba.clicar(p => p['aria-label'] === 'Dismiss', 'dismiss')
  assert.equal(drafts.selectedPreviewDraft(saved.ownerId), null)
  assert.equal(aba.achar((_, tag) => tag === 'a').length, 0)
  await aba.desmontar()
}
console.log('OK Preview draft')

// Falhou o login social. Reabrir a revisão não confirma autorização nem envia o roteiro.
{
  const retry = loader()('lib/growth/creationOAuthFailureHandoff').buildCreationOAuthFailureHandoff
  const review = '/go/fictional_draft_007'
  const authorize = '/api/mcp/studio/oauth/authorize?' + new URLSearchParams({
    client_id: 'demo', response_type: 'code', redirect_uri: 'https://example.test/back',
    state: 'sample&step', code_challenge_method: 'S256', code_challenge: 'x'.repeat(43),
  })
  for (const path of [review, authorize]) {
    const { loginPath, telemetry } = retry(path)
    const login = new URL(loginPath, 'https://example.test')
    assert.equal(login.pathname, '/login')
    assert.equal(login.searchParams.get('error'), 'oauth_failed')
    assert.equal(login.searchParams.get('redirect'), path)
    assert.equal(telemetry.has_saved_creation, false)
    assert.doesNotMatch(JSON.stringify(telemetry), /sample|fictional|example\.test/)
  }
  for (const bad of [review + '?auto=1', '/go/short', '//example.test' + review, '/other/..' + review,
    authorize + '&action=allow', authorize + '&client_id=b', authorize.replace('S256', 'plain'),
    authorize.replace('/authorize?', '/token?'), authorize + '#fragment']) assert.equal(retry(bad).loginPath, null)
}
console.log('OK Social login retry')

// O painel do rodapé funciona antes da consulta de região, inclusive sem escrita de cookie.
for (const fail of [true, false]) for (const choice of ['reject', 'accept']) {
  const aba = abrir({ comoNoNavegador: true })
  const load = loader({ react: aba.m('react'), 'next/navigation': aba.m('next/navigation'),
    'next/link': aba.m('next/link'), 'react-dom': aba.m('react-dom'),
    '@/components/InterfaceLanguage': { useInterfaceLanguage: () => 'en' } })
  const { CONSENT_COOKIE, OPEN_PRIVACY_CHOICES_EVENT } = load('lib/consent')
  let open, finish
  const oldChoice = choice === 'reject' ? 'granted' : 'denied'
  Object.defineProperty(document, 'cookie', { get: () => CONSENT_COOKIE + '=v1.' + oldChoice, set() {} })
  window.addEventListener = (name, fn) => { if (name === OPEN_PRIVACY_CHOICES_EVENT) open = fn }
  globalThis.fetch = (_, opts) => opts.method === 'POST' ? Promise.resolve({ ok: true }) :
    new Promise((resolve, reject) => { finish = () => fail ? reject(Error('offline')) :
      resolve({ ok: true, json: async () => ({ region: 'opt_out' }) }) })
  const tag = name => createElement('span', { 'data-probe': name })
  await aba.montar(createElement(load('components/ConsentManager').default, { marketing: tag('ads'), clarity: tag('metrics') }))
  const mounted = () => aba.achar(p => p['data-probe']).length
  open()
  await aba.assentar()
  await aba.clicar(p => p['data-consent'] === choice, choice)
  assert.equal(mounted(), 0)
  finish()
  await aba.assentar()
  assert.equal(mounted(), choice === 'reject' ? 0 : 2)
  assert.equal(aba.achar(p => p.role === 'dialog').length, 0)
  await aba.desmontar()
}
console.log('OK Privacy choices')

// A resposta antiga não substitui o nome digitado e não confirma uma edição posterior.
{
  const aba = abrir({ comoNoNavegador: true })
  let read, complete
  const sent = []
  const auth = {
    getUser: () => new Promise(resolve => { read = name => resolve({ data: { user: { user_metadata: { full_name: name } } } }) }),
    updateUser: ({ data }) => new Promise(resolve => { sent.push(data.full_name); complete = resolve }),
  }
  const load = loader({
    react: aba.m('react'), 'next/navigation': aba.m('next/navigation'), 'next/link': aba.m('next/link'),
    '@/lib/analytics': aba.m('@/lib/analytics'), '@/lib/supabase/client': { createClient: () => ({ auth }) },
    '@/lib/auth/sairDaContaCliente': {}, '@/lib/siteNovoContext': { useSiteNovoActive: () => false },
    '@/components/InterfaceLanguage': { useInterfaceLanguage: () => 'en', InterfaceLanguageSelect: () => null },
    '@/components/conta/useContaCopy': { useContaCopy: () => s => s },
    '@/components/FreeTierOfferProvider': { useFreeTierOffer: () => ({}) },
    '@/components/pricing/usePrimeiroMes': { usePrimeiroMes: () => null },
    '@/lib/credits/regraNaTela2701': { useRegraDaConta: () => 'filme', useRegraDaCompra: () => 'filme' },
    '@/components/conta/LinhaInstalar': () => null, '@/components/conta/GanheNaConta': () => null,
    '@/components/billing/CancelSaveFlow': () => null, '@/components/billing/Month2AnnualOffer': () => null,
    '@/components/billing/QualityRefundNotice2712': () => null,
  })
  const Account = load('app/(dashboard)/account/AccountClient').default
  await aba.montar(createElement(Account, { ownerId: 'demo', email: 'demo@example.test' }))
  const input = p => p.id === 'account-name'
  const button = () => aba.texto(aba.um(p => p.type === 'submit', 'save'))
  const save = () => aba.um(p => p.className === 'account-nome').props.onSubmit({ preventDefault() {} })
  await aba.escrever(input, 'First')
  read('Earlier')
  await aba.assentar()
  assert.equal(aba.um(input).props.value, 'First')
  save()
  await aba.assentar()
  await aba.escrever(input, 'Second')
  complete({ error: null })
  await aba.assentar()
  assert.equal(aba.um(input).props.value, 'Second')
  assert.equal(button(), 'Save')
  save()
  complete({ error: null })
  await aba.assentar()
  assert.deepEqual(sent, ['First', 'Second'])
  assert.equal(button(), 'Saved')
  await aba.escrever(input, 'Third')
  assert.equal(button(), 'Save')
  await aba.desmontar()
}
console.log('OK Account name')

// A aba, sem outros comandos da URL inicial, sobrevive ao login.
{
  const load = loader({
    'next/navigation': { redirect: href => { throw Error(href) } },
    './AccountClient': () => null, '@/lib/reverseTrial': {},
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: null } }) } }) },
  })
  const page = load('app/(dashboard)/account/page').default
  const { resolveAuthRedirect } = load('lib/authRedirect')
  const valid = ['earn', 'billing', 'profile', 'usage', 'manage', 'members']
  for (const tab of [...valid, undefined, ['earn', 'billing'], 'earn&other=1', 'unknown']) {
    await assert.rejects(page({ searchParams: { tab, other: 'ignore' } }), error => {
      const login = new URL(error.message, 'https://example.test')
      assert.equal(login.pathname, '/login')
      const expected = valid.includes(tab) ? '/account?tab=' + tab : '/account'
      assert.equal(resolveAuthRedirect(login.searchParams.get('redirect')), expected)
      return true
    })
  }
}
console.log('OK Account tab')
